// 구글 시트의 읽기 기록을 MongoDB로 옮긴다.
// 미리보기: node --env-file=.env.local scripts/migrate-records.ts
// 실제 저장: 위 명령 끝에 --write
// 이미 있는 기록은 건드리지 않으므로 여러 번 돌려도 된다.
import mongoose from 'mongoose';
import ReadingRecord from '../models/ReadingRecord.ts';
import { mergeSheetRows, type SheetRow } from '../lib/readingRecord.ts';

const SHEET_URL =
    'https://opensheet.elk.sh/1LrUC8zEKsmAgi7pIeWUIQR8ufOd0F0nGI65ix7UMXr8/%ED%95%A8%EC%98%A8%EC%84%B1DB';
const BATCH = 1000;

const keyOf = ({ name, year, index }: { name: string; year: string; index: string }) =>
    JSON.stringify([name, year, index]);

const loadExistingKeys = async () =>
    new Set((await ReadingRecord.find().select('name year index').lean()).map(keyOf));

async function migrate() {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI가 없습니다.');
    const isWrite = process.argv.includes('--write');

    const res = await fetch(SHEET_URL);
    if (!res.ok) throw new Error(`시트를 읽지 못했습니다: ${res.status}`);
    const rows: SheetRow[] = await res.json();

    // 미리보기는 DB에 아무것도(색인도) 만들지 않는다
    await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
    console.log(`DB: ${mongoose.connection.host}/${mongoose.connection.name}`);

    const schedules = await mongoose.connection.collection('schedules').find().toArray();
    const daycounts = new Map(schedules.map((s) => [`${s.year}-${s.index}`, String(s.daycount)]));
    const merged = mergeSheetRows(rows, daycounts);
    const existing = await loadExistingKeys();
    const missing = merged.filter((record) => !existing.has(keyOf(record)));

    console.log(`시트 ${rows.length}행 → 합친 기록 ${merged.length}건, 이름 ${new Set(merged.map((r) => r.name)).size}명`);
    console.log(`이미 있음 ${merged.length - missing.length}건, 새로 옮길 기록 ${missing.length}건`);

    if (!isWrite) {
        console.log('미리보기라 저장하지 않았습니다. 저장하려면 --write를 붙이세요.');
        return;
    }

    await ReadingRecord.createIndexes();
    for (let i = 0; i < missing.length; i += BATCH) {
        await ReadingRecord.bulkWrite(
            missing.slice(i, i + BATCH).map(({ name, year, index, ...rest }) => ({
                updateOne: { filter: { name, year, index }, update: { $setOnInsert: rest }, upsert: true },
            })),
        );
    }

    const saved = await loadExistingKeys();
    const lost = merged.filter((record) => !saved.has(keyOf(record)));
    if (lost.length) throw new Error(`옮겨지지 않은 기록이 ${lost.length}건 있습니다.`);
    console.log(`완료: 시트의 기록 ${merged.length}건이 모두 DB에 있습니다. (DB 전체 ${saved.size}건)`);
}

try {
    await migrate();
} catch (error) {
    console.error('이관 실패:', error);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
