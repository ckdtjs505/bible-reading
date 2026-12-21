import { create } from "zustand";
import { persist } from "zustand/middleware";

// 이름별로 받은 기도를 마지막으로 본 시각. 이 기기에만 둔다
interface PrayersSeenState {
  seenAt: Record<string, number>;
  markSeen: (name: string) => void;
  // 이름별로 알림을 마지막으로 띄운 날(한국 시간). 같은 날 다시 열면 띄우지 않는다
  noticedOn: Record<string, string>;
  markNoticed: (name: string, day: string) => void;
}

export const usePrayersSeen = create<PrayersSeenState>()(
  persist(
    (set) => ({
      seenAt: {},
      markSeen: (name) => set((state) => ({ seenAt: { ...state.seenAt, [name]: Date.now() } })),
      noticedOn: {},
      markNoticed: (name, day) => set((state) => ({ noticedOn: { ...state.noticedOn, [name]: day } })),
    }),
    { name: "prayersSeen" },
  ),
);
