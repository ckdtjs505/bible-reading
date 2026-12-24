import { create } from "zustand";
import { persist } from "zustand/middleware";
import { verseKey } from "../lib/footprints.ts";

// 본문에서 눌러 담은 구절 하나('오늘 내게 주신 말씀')
interface PickedVerse {
  book: string;
  chapter: number;
  verse: number;
  content: string; // 그 절의 본문 글
  createdAt: number; // 담은 시각(ms). 30일이 지나면 지운다
}

// 날짜("2026-1-5") → 그날 담은 구절 목록. 빈 목록은 '담았다가 모두 뺀 날'이라는 표시다
type VersesByDate = Record<string, PickedVerse[]>;

interface PickedVersesState {
  verses: VersesByDate;
  addVerse: (date: string, verse: Omit<PickedVerse, "createdAt">) => void;
  removeVerse: (date: string, verse: Omit<PickedVerse, "createdAt" | "content">) => void;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

// 담은 지 30일이 지난 구절을 치운다. 빈 목록은 남긴다. 지우면 뺀 구절이 서버 기록에서 되살아난다(Verses)
const dropOldVerses = (verses: VersesByDate): VersesByDate => {
  const isRecent = ({ createdAt }: PickedVerse) => Date.now() - createdAt <= THIRTY_DAYS;
  return Object.fromEntries(
    Object.entries(verses)
      .filter(([, list]) => list.length === 0 || list.some(isRecent))
      .map(([date, list]) => [date, list.filter(isRecent)]),
  );
};

// 날짜별로 담은 구절. 이 기기에 저장한다
export const usePickedVersesStore = create<PickedVersesState>()(
  persist(
    (set) => ({
      verses: {},
      addVerse: (date, verse) =>
        set(({ verses }) => {
          const list = verses[date] ?? [];
          if (list.some((v) => verseKey(v) === verseKey(verse))) return {}; // 이미 담은 구절
          return { verses: dropOldVerses({ ...verses, [date]: [...list, { ...verse, createdAt: Date.now() }] }) };
        }),
      removeVerse: (date, verse) =>
        set(({ verses }) => ({
          verses: { ...verses, [date]: (verses[date] ?? []).filter((v) => verseKey(v) !== verseKey(verse)) },
        })),
    }),
    { name: "pickedVerses" },
  ),
);
