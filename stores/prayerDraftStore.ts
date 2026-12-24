import { create } from "zustand";
import { persist } from "zustand/middleware";

// 하루치 기도 초안
interface PrayerDraft {
  pray: string; // 한줄기도
  prayForUser: string; // 앞사람을 위한 기도
  prayForName?: string; // 기도를 받는 사람 이름. 예전에 저장한 초안에는 없다
  updatedAt: number; // 마지막으로 고친 시각(ms). 30일이 지나면 지운다
}

// 날짜("2026-1-5") → 그날 초안
type Drafts = Record<string, PrayerDraft>;

interface PrayerDraftState {
  drafts: Drafts;
  // 바뀐 칸만 넘긴다. 나머지 칸은 쓰던 대로 둔다
  setDraft: (date: string, patch: Partial<Omit<PrayerDraft, "updatedAt">>) => void;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
const EMPTY = { pray: "", prayForUser: "", prayForName: "" };

// 남길 초안인지: 30일 안에 고쳤고, 한 칸이라도 글이 있다
const isWorthKeeping = ({ pray, prayForUser, prayForName, updatedAt }: PrayerDraft) =>
  Date.now() - updatedAt <= THIRTY_DAYS && Boolean(pray || prayForUser || prayForName);

// 날짜별로 쓰던 기도. 기록하기 전까지 이 기기에만 저장한다
export const usePrayerDraftStore = create<PrayerDraftState>()(
  persist(
    (set) => ({
      drafts: {},
      setDraft: (date, patch) =>
        set(({ drafts }) => {
          const draft = { ...EMPTY, ...drafts[date], ...patch, updatedAt: Date.now() };
          const entries = Object.entries({ ...drafts, [date]: draft });
          return { drafts: Object.fromEntries(entries.filter(([, d]) => isWorthKeeping(d))) };
        }),
    }),
    { name: "prayerDraft" },
  ),
);
