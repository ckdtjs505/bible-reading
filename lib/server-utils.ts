import dbConnect from '@/lib/db';
import { formatKstDate } from '@/lib/readingRecord';
import ReadingRecord from '@/models/ReadingRecord';
import Schedule from '@/models/Schedule';

// 한국 시간(UTC+9) 기준 오늘
export const getKstToday = () => {
    const [year, month, day] = formatKstDate(new Date()).split('. ').map(Number);
    return { year, month, day };
};

export const getCurrentDaycount = async (): Promise<number> => {
    const { year, month, day } = getKstToday();

    await dbConnect();
    const currentPlan = await Schedule.findOne({ date: `${year}-${month}-${day}` });

    return currentPlan ? Number(currentPlan.daycount) : -1;
};

export type ReadingStatus = {
    Timestamp: string;
    name: string;
    daycnt: string;
    myMessage: string;
    pray: string;
}[];

// 그 해의 모든 기록 (오래된 순). 관리자 화면에서만 쓴다
export const getReadingLogs = async (year: string): Promise<ReadingStatus> => {
    await dbConnect();
    const records = await ReadingRecord.find({ year }).sort({ recordedAt: 1, _id: 1 }).lean();

    return records.map(({ recordedAt, name, daycount, myMessage, pray }) => ({
        Timestamp: formatKstDate(recordedAt),
        name,
        daycnt: daycount,
        myMessage: myMessage ?? '',
        pray: pray ?? '',
    }));
};
