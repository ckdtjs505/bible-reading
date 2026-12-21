import { create } from "zustand";
import { persist } from "zustand/middleware";

// 날짜별로 쓰던 기도 초안
interface PrayerDraft {
  pray: string;
  prayForUser: string;
  prayForName?: string;
  updatedAt: number;
}

type Drafts = Record<string, PrayerDraft>;

interface PrayerDraftState {
  drafts: Drafts;
  setDraft: (
    date: string,
    patch: Partial<Pick<PrayerDraft, "pray" | "prayForUser" | "prayForName">>,
  ) => void;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

// 현재 시간 기준으로 30일 이내 초안만 남긴다
const filterOldDrafts = (drafts: Drafts): Drafts => {
  const now = Date.now();
  return Object.keys(drafts).reduce((acc, date) => {
    if (now - drafts[date].updatedAt <= THIRTY_DAYS) {
      acc[date] = drafts[date];
    }
    return acc;
  }, {} as Drafts);
};

export const usePrayerDraft = create<PrayerDraftState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => {
        set({ _hasHydrated: state });
      },
      drafts: {},
      setDraft: (date, patch) => {
        set((state) => {
          const prev = state.drafts[date] ?? {
            pray: "",
            prayForUser: "",
            updatedAt: 0,
          };
          const nextDraft: PrayerDraft = {
            pray: patch.pray ?? prev.pray,
            prayForUser: patch.prayForUser ?? prev.prayForUser,
            prayForName: patch.prayForName ?? prev.prayForName ?? "",
            updatedAt: Date.now(),
          };
          const nextDrafts: Drafts = {
            ...state.drafts,
            [date]: nextDraft,
          };
          // 칸이 모두 비어 있으면 해당 날짜 초안을 지운다
          if (!nextDraft.pray && !nextDraft.prayForUser && !nextDraft.prayForName) {
            delete nextDrafts[date];
          }
          return { drafts: filterOldDrafts(nextDrafts) };
        });
      },
    }),
    {
      name: "prayerDraft",
      partialize: ({ drafts }) => ({ drafts }),
      onRehydrateStorage: (state) => {
        return () => state?.setHasHydrated(true);
      },
    },
  ),
);
