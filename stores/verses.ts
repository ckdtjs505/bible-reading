import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Bible = "revised" | "woorimal" | "newHangul";

interface VersesState {
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  bible: Bible;
  setBible: (data: Bible) => void;
  // 본문에 함께 머문 사람 수, 지난해 내 발자국을 보일지. 원치 않으면 성경 설정에서 끈다
  showShared: boolean;
  showFootprints: boolean;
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
    }),
    {
      name: "verses",
      onRehydrateStorage: (state) => {
        return () => state.setHasHydrated(true);
      },
      partialize: ({ bible, showShared, showFootprints }) => ({ bible, showShared, showFootprints }),
    },
  ),
);
export default useVerses;
