// Raw data from DB/API
export type ScheduleItem = {
  _id?: string; // MongoDB ID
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

// Application Level Plan (Grouped by date)
export type Plan = {
  index: string;
  daycount: string;
  date: string;
  lang: string;
  img: string;
  videoId: string;
  verseRange: VerseRange[];
};

type VerseRange = {
  book: string;
  start: number;
  end: number;
};

export type Verse = {
  chapter: number;
  verse: number;
  message?: string;
};
