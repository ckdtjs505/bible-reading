import { create } from "zustand";
import { persist } from "zustand/middleware";

// 이름별로 받은 기도를 마지막으로 본 시각. 이 기기에만 둔다
interface PrayersSeenState {
  seenAt: Record<string, number>;
  markSeen: (name: string) => void;
}

export const usePrayersSeen = create<PrayersSeenState>()(
  persist(
    (set) => ({
      seenAt: {},
      markSeen: (name) => set((state) => ({ seenAt: { ...state.seenAt, [name]: Date.now() } })),
    }),
    { name: "prayersSeen" },
  ),
);
