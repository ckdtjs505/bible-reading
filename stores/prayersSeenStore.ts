import { create } from "zustand";
import { persist } from "zustand/middleware";

// 이름별로 받은 기도를 마지막으로 본 시각. 이 기기에만 둔다
interface PrayersSeenState {
  seenAt: Record<string, number>; // 이름 → 마지막으로 본 시각(ms). 이보다 늦게 온 기도가 '안 본 기도'
  markSeen: (name: string) => void; // 받은 기도 창을 열면 지금 시각으로 바꾼다
}

export const usePrayersSeenStore = create<PrayersSeenState>()(
  persist(
    (set) => ({
      seenAt: {},
      markSeen: (name) => set((state) => ({ seenAt: { ...state.seenAt, [name]: Date.now() } })),
    }),
    { name: "prayersSeen" },
  ),
);
