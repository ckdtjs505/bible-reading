import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * 본문에서 골라 담은 구절('오늘 내게 주신 말씀').
 */
interface PickedVerse {
  book: string;
  chapter: number;
  verse: number;
  content: string; // 그 절의 본문 글
  createAt: number; // 담은 시각(ms). 30일이 지나면 지운다
}

// 날짜("2026-1-5") → 그날 담은 구절 목록
type VersesByDate = Record<string, PickedVerse[]>;

interface PickedVersesState {
  verses: VersesByDate;
  addVerse: (date: string, verse: Omit<PickedVerse, "createAt">) => void;
  removeVerse: (
    date: string,
    verse: Omit<PickedVerse, "createAt" | "content">,
  ) => void;
  clearVerses: (date: string) => void;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
}

// 현재 시간 기준으로 30일 이내 데이터만 유지
const filterOldVerses = (verses: VersesByDate) => {
  const now = Date.now();
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

  return Object.keys(verses).reduce((acc, date) => {
    const filtered = verses[date].filter(
      (v) => now - v.createAt <= THIRTY_DAYS,
    );
    if (filtered.length > 0) {
      acc[date] = filtered;
    }
    return acc;
  }, {} as VersesByDate);
};

export const usePickedVerses = create<PickedVersesState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => {
        set({
          _hasHydrated: state,
        });
      },
      verses: {},
      addVerse: (date, newVerse) => {
        set((state) => {
          const currentVerses = state.verses[date] || [];

          // 같은 책·장·절을 이미 담았으면 다시 넣지 않는다
          const exists = currentVerses.some(
            (m) =>
              m.book === newVerse.book &&
              m.chapter === newVerse.chapter &&
              m.verse === newVerse.verse,
          );

          if (exists) {
            return { verses: state.verses };
          }

          const newVerses = {
            ...state.verses,
            [date]: [
              ...currentVerses,
              { ...newVerse, createAt: Date.now() },
            ],
          };

          // 담을 때마다 30일 지난 구절을 함께 치운다
          const filteredVerses = filterOldVerses(newVerses);
          return { verses: filteredVerses };
        });
      },
      // 그날 목록에서 같은 책·장·절을 뺀다
      removeVerse: (date, verseToRemove) => {
        set((state) => {
          const updatedVerses = (state.verses[date] || []).filter(
            (v) =>
              !(
                v.book === verseToRemove.book &&
                v.chapter === verseToRemove.chapter &&
                v.verse === verseToRemove.verse
              ),
          );

          const newVerses = {
            ...state.verses,
            [date]: updatedVerses,
          };
          return { verses: newVerses };
        });
      },
      // 그날 담은 구절을 모두 비운다. 빈 목록을 남겨 '이 날은 이미 만졌다'는 표시가 된다
      clearVerses: (date: string) =>
        set((state) => {
          const newVerses = {
            ...state.verses,
            [date]: [],
          };

          return { verses: newVerses };
        }),
    }),
    {
      // 키를 바꾸면 기기에 담아 둔 구절이 사라지므로 예전 이름 그대로 둔다
      name: "receivedMessage-v2", // Versioned to avoid conflicts with old string-based data
      // 버전 0은 담은 구절을 messages에 저장했다. verses로 옮긴다
      version: 1,
      migrate: (persisted, version) => {
        const old = persisted as { messages?: VersesByDate; verses?: VersesByDate };
        if (version === 0) return { verses: old.messages ?? {} } as PickedVersesState;
        return old as PickedVersesState;
      },
      onRehydrateStorage: (state) => {
        return () => state.setHasHydrated(true);
      },
    },
  ),
);
