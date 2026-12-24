import { create } from "zustand";
import { persist } from "zustand/middleware";

// 하루치 기도 칸에 쓴 글
interface PrayerInput {
  pray: string; // 한줄기도
  prayForUser: string; // 앞사람을 위한 기도
  prayForName?: string; // 기도를 받는 사람 이름. 예전에 저장한 글에는 없다
  updatedAt: number; // 마지막으로 고친 시각(ms). 30일이 지나면 지운다
}

// 날짜("2026-1-5") → 그날 쓴 글
type Inputs = Record<string, PrayerInput>;

interface PrayerInputState {
  inputs: Inputs;
  // 바뀐 칸만 넘긴다. 나머지 칸은 쓰던 대로 둔다
  setInput: (date: string, patch: Partial<Omit<PrayerInput, "updatedAt">>) => void;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
const EMPTY = { pray: "", prayForUser: "", prayForName: "" };

// 남길 글인지: 30일 안에 고쳤고, 한 칸이라도 글이 있다
const isWorthKeeping = ({ pray, prayForUser, prayForName, updatedAt }: PrayerInput) =>
  Date.now() - updatedAt <= THIRTY_DAYS && Boolean(pray || prayForUser || prayForName);

// 예전 이름(prayerDraft)으로 저장된 글을 새 이름으로 옮긴다. 스토어가 저장값을 읽기 전에 불러야 한다.
// shortcut: 글은 30일만 남으므로 2027년 2월부터는 이 함수를 지워도 된다
const moveOldDrafts = () => {
  try {
    const old = localStorage.getItem("prayerDraft");
    if (!old) return;
    const inputs = JSON.parse(old).state.drafts ?? {};
    localStorage.setItem("prayerInput", JSON.stringify({ state: { inputs }, version: 0 }));
    localStorage.removeItem("prayerDraft");
  } catch {} // 서버이거나 저장소가 막혀 있으면 옮길 글도 없다
};
moveOldDrafts();

// 날짜별로 쓰던 기도. 기록하기 전까지 이 기기에만 저장한다
export const usePrayerInputStore = create<PrayerInputState>()(
  persist(
    (set) => ({
      inputs: {},
      setInput: (date, patch) =>
        set(({ inputs }) => {
          const input = { ...EMPTY, ...inputs[date], ...patch, updatedAt: Date.now() };
          const entries = Object.entries({ ...inputs, [date]: input });
          return { inputs: Object.fromEntries(entries.filter(([, d]) => isWorthKeeping(d))) };
        }),
    }),
    { name: "prayerInput" },
  ),
);
