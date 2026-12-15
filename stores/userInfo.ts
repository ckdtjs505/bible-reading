import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type userInfoParam = {
  userName: string;
  setUserName: (data: string) => void;
  completedIndexList: string[];
  setCompletedIndexList: (indices: string[]) => void;
  addCompletedIndexList: (index: string) => void;
  // 이번 방문에 서버 기록을 받았는지. 저장하지 않으므로 새로 열면 false
  recordsLoaded: boolean;
  _hasHydrated: boolean;
  setHasHydrated: (data: boolean) => void;
};

export { readKey } from "@/lib/planDays";

const useUserInfo = create<userInfoParam>()(
  persist(
    (set) => ({
      userName: "",
      setUserName: (userName: string) => {
        // 이름이 바뀌면 앞사람의 읽음 표시를 바로 비운다
        set((state) =>
          state.userName === userName ? state : { userName, completedIndexList: [], recordsLoaded: false },
        );
      },
      completedIndexList: [],
      setCompletedIndexList: (indices: string[]) => {
        // 이름 변경 후 진입시 이전에 저장했던 정보가 남아 있음
        set(() => ({
          completedIndexList: [...indices],
          recordsLoaded: true,
        }));
      },
      addCompletedIndexList: (index: string) => {
        set((state) => ({
          completedIndexList: [...state.completedIndexList, index],
        }));
      },
      recordsLoaded: false,
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => {
        set({
          _hasHydrated: state,
        });
      },
    }),
    {
      name: "userName",
      onRehydrateStorage: (state) => {
        return () => state.setHasHydrated(true);
      },
      storage: createJSONStorage(() => localStorage),
      partialize: ({ userName, completedIndexList }) => ({ userName, completedIndexList }),
      version: 1,
    },
  ),
);

export default useUserInfo;
