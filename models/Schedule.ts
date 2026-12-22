
import mongoose, { Schema, Document } from 'mongoose';

// 읽기 일정 한 줄. 여러 권을 읽는 날은 같은 날짜로 여러 줄이다. 모든 칸이 문자열이다
export interface ISchedule extends Document {
    year: string;
    index: string; // 그해 분량 번호
    daycount: string; // 몇 일차
    date: string; // "2026-1-5"(0을 채우지 않음)
    lang: string;
    book: string; // 책 이름. 함온성 데이는 "함온성데이"
    start: string; // 시작 장
    end: string; // 끝 장
    img: string; // 요약 그림 주소
    videoId: string; // 유튜브 해설 영상 id
}

const ScheduleSchema = new Schema<ISchedule>(
    {
        year: { type: String, required: true, index: true },
        index: { type: String, required: true },
        // 함온성 데이는 일차에 들지 않아 비워 둔다
        daycount: { type: String, default: '' },
        date: { type: String, required: true, index: true },
        lang: { type: String, default: 'kor' },
        book: { type: String, required: true },
        start: { type: String, default: '' },
        end: { type: String, default: '' },
        img: { type: String, default: '' },
        videoId: { type: String, default: '' },
    },
    {
        timestamps: true,
    }
);

// 이미 만든 모델이 있으면 그것을 쓴다(개발 중 다시 불러올 때 중복 오류 방지)
const Schedule = mongoose.models.Schedule || mongoose.model<ISchedule>('Schedule', ScheduleSchema);

export default Schedule;
