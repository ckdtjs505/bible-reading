import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { usePrayerDraft } from "@/stores/prayerDraft";
import { useReceivedMessages } from "@/stores/todayMessage";

type userInfoParam = {
  userName: string;
  setUserName: (data: string) => void;
  completedIndexList: string[];
  setCompletedIndexList: (indices: string[]) => void;
  addCompletedIndexList: (index: string) => void;
  // 이번 방문에 서버 기록을 받았는지. 저장하지 않으므로 새로 열면 false
  recordsLoaded: boolean;
  // 서버 기록 불러오기 실패 여부와 재시도 횟수(저장하지 않음)
  recordsError: boolean;
  recordsRetry: number;
  setRecordsError: (error: boolean) => void;
  retryRecords: () => void;
  _hasHydrated: boolean;
  setHasHydrated: (data: boolean) => void;
};

export { readKey } from "@/lib/planDays";

const useUserInfo = create<userInfoParam>()(
  persist(
    (set, get) => ({
      userName: "",
      setUserName: (userName: string) => {
        const prev = get().userName;
        if (prev === userName) return;
        // 이름이 바뀌면 앞사람의 담은 구절과 기도 초안도 비운다. 남겨 두면 새 이름의 기록으로 저장될 수 있다.
        // 처음 이름을 넣을 때는 이름 없이 담아 둔 구절과 초안을 살린다
        if (prev) {
          useReceivedMessages.setState({ messages: {} });
          usePrayerDraft.setState({ drafts: {} });
        }
        // 이름이 바뀌면 앞사람의 읽음 표시를 바로 비운다
        set({
          userName,
          completedIndexList: [],
          recordsLoaded: false,
          recordsError: false,
        });
      },
      completedIndexList: [],
      setCompletedIndexList: (indices: string[]) => {
        // 이름 변경 후 진입시 이전에 저장했던 정보가 남아 있음
        set(() => ({
          completedIndexList: [...indices],
          recordsLoaded: true,
          recordsError: false,
        }));
      },
      addCompletedIndexList: (index: string) => {
        set((state) => ({
          completedIndexList: [...state.completedIndexList, index],
        }));
      },
      recordsLoaded: false,
      recordsError: false,
      recordsRetry: 0,
      setRecordsError: (recordsError: boolean) => {
        set({ recordsError });
      },
      retryRecords: () => {
        set((state) => ({
          recordsError: false,
          recordsRetry: state.recordsRetry + 1,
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
      partialize: ({ userName, completedIndexList }) => ({ userName, completedIndexList }),
      version: 1,
    },
  ),
);

export default useUserInfo;
