import mongoose from 'mongoose';
import type { MergedRecord } from '../lib/readingRecord.ts';

const ReadingRecordSchema = new mongoose.Schema<MergedRecord>({
    name: { type: String, required: true },
    year: { type: String, required: true },
    index: { type: String, required: true },
    daycount: { type: String, required: true },
    myMessage: { type: String, default: '' },
    pray: { type: String, default: '' },
    prayForUser: { type: String, default: '' },
    recordedAt: { type: Date, required: true },
});

// 한 사람이 한 분량을 한 번만 기록한다
ReadingRecordSchema.index({ name: 1, year: 1, index: 1 }, { unique: true });
ReadingRecordSchema.index({ year: 1, recordedAt: 1, _id: 1 });

const ReadingRecord: mongoose.Model<MergedRecord> =
    mongoose.models.ReadingRecord || mongoose.model<MergedRecord>('ReadingRecord', ReadingRecordSchema);

export default ReadingRecord;
