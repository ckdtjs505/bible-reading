import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Bible = "revised" | "woorimal" | "newHangul";

interface VersesState {
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  bible: Bible;
  setBible: (data: Bible) => void;
  // 본문에 함께 머문 사람 수, 지난해 내 발자국, 담은 구절 책갈피를 보일지. 원치 않으면 성경 설정에서 끈다
  showShared: boolean;
  showFootprints: boolean;
  showMarks: boolean;
  // 열 때 오늘 진행한 인원을 잠깐 띄울지. 같은 설정 창에서 끈다
  showTodayCount: boolean;
}

const useVerses = create<VersesState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => {
        set({
          _hasHydrated: state,
        });
      },
      bible: "woorimal",
      setBible: (bible: Bible) => {
        set(() => ({
          bible: bible,
        }));
      },
      showShared: true,
      showFootprints: true,
      showMarks: true,
      showTodayCount: true,
    }),
    {
      name: "verses",
      onRehydrateStorage: (state) => {
        return () => state.setHasHydrated(true);
      },
      partialize: ({ bible, showShared, showFootprints, showMarks, showTodayCount }) => ({
        bible,
        showShared,
        showFootprints,
        showMarks,
        showTodayCount,
      }),
    },
  ),
);
export default useVerses;
