import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type userInfoParam = {
  userName: string;
  setUserName: (data: string) => void;
  completedIndexList: string[];
  setCompletedIndexList: (indices: string[]) => void;
  addCompletedIndexList: (index: string) => void;
  _hasHydrated: boolean;
  setHasHydrated: (data: boolean) => void;
};

// 분량 번호는 해마다 1부터 다시 시작하므로 읽음 표시는 해와 함께 기억한다
export const readKey = (date: string, index: string) => `${date.split("-")[0]}-${index}`;

const useUserInfo = create<userInfoParam>()(
  persist(
    (set) => ({
      userName: "",
      setUserName: (userName: string) => {
        // 이름이 바뀌면 앞사람의 읽음 표시를 바로 비운다
        set((state) =>
          state.userName === userName ? state : { userName, completedIndexList: [] },
        );
      },
      completedIndexList: [],
      setCompletedIndexList: (indices: string[]) => {
        // 이름 변경 후 진입시 이전에 저장했던 정보가 남아 있음
        set(() => ({
          completedIndexList: [...indices],
        }));
      },
      addCompletedIndexList: (index: string) => {
        set((state) => ({
          completedIndexList: [...state.completedIndexList, index],
        }));
      },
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
      version: 1,
    },
  ),
);

export default useUserInfo;
