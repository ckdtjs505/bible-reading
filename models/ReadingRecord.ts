import mongoose from 'mongoose';
import type { StoredRecord } from '../lib/server/recordInput.ts';

// 읽기 기록 한 건: 한 사람이 한 분량을 읽고 남긴 말씀과 기도. 칸 뜻은 lib/server/recordInput.ts의 RecordInput
const ReadingRecordSchema = new mongoose.Schema<StoredRecord>({
    name: { type: String, required: true },
    year: { type: String, required: true },
    index: { type: String, required: true },
    daycount: { type: String, required: true },
    myMessage: { type: String, default: '' },
    pray: { type: String, default: '' },
    prayForUser: { type: String, default: '' },
    prayForName: { type: String, default: '' },
    recordedAt: { type: Date, required: true },
});

// 한 사람이 한 분량을 한 번만 기록한다
ReadingRecordSchema.index({ name: 1, year: 1, index: 1 }, { unique: true });
// 해마다 기록 시각 순으로 훑을 때(오늘 인원, 관리자 현황)
ReadingRecordSchema.index({ year: 1, recordedAt: 1, _id: 1 });
// 나를 위한 기도 모아보기
ReadingRecordSchema.index({ prayForName: 1, recordedAt: -1 });

const ReadingRecord: mongoose.Model<StoredRecord> =
    mongoose.models.ReadingRecord || mongoose.model<StoredRecord>('ReadingRecord', ReadingRecordSchema);

export default ReadingRecord;
