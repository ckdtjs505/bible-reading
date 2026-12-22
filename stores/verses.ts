import { create } from "zustand";
import { persist } from "zustand/middleware";

// 번역본: 개역개정, 우리말, 새한글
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

// 성경 설정 창에서 고르는 값. 이 기기에 저장한다
const useVerses = create<VersesState>()(
  persist(
    (set) => ({
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => {
        set({
          _hasHydrated: state,
        });
      },
      bible: "woorimal", // 처음엔 우리말 성경
      setBible: (bible: Bible) => {
        set(() => ({
          bible: bible,
        }));
      },
      // 처음엔 모두 켜 둔다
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
      // 설정 값만 저장한다(_hasHydrated는 빼고)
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
