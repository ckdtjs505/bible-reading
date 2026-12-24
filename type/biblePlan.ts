// /api/schedule이 주는 일정 한 줄(DB 그대로). 칸 뜻은 models/Schedule.ts
export type ScheduleItem = {
  _id?: string; // MongoDB 문서 id
  year?: string;
  index: string;
  daycount: string;
  date: string;
  lang: string;
  book: string;
  start: string;
  end: string;
  img: string;
  videoId: string;
};

// 화면에서 쓰는 하루 분량: 같은 날짜의 일정 줄을 하나로 묶은 것(lib/dailyPlan.ts)
export type DailyPlan = {
  index: string;
  daycount: string;
  date: string;
  lang: string;
  img: string;
  videoId: string;
  verseRange: VerseRange[]; // 그날 읽을 책과 장 범위. 여러 권이면 여럿
};

// 책 한 권에서 읽을 장 범위(start장부터 end장까지)
type VerseRange = {
  book: string;
  start: number;
  end: number;
};

// 본문 한 절
export type Verse = {
  chapter: number;
  verse: number;
  content: string; // 절 본문 글
};
