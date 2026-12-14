// 읽기 기록 전체를 backup/ 아래 JSON 파일로 내보낸다. 개인정보라 git에 올리지 않는다.
// node --env-file=.env.local scripts/export-records.ts
import fs from 'node:fs';
import mongoose from 'mongoose';
import ReadingRecord from '../models/ReadingRecord.ts';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI가 없습니다.');

await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
try {
    const records = await ReadingRecord.find().lean();
    const file = `backup/records-${new Date().toISOString().replaceAll(':', '-')}.json`;
    fs.mkdirSync('backup', { recursive: true });
    fs.writeFileSync(file, JSON.stringify(records), { mode: 0o600 });
    console.log(`${records.length}건을 ${file}에 저장했습니다.`);
} finally {
    await mongoose.disconnect();
}
