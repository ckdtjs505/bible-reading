import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { usePrayerDraft } from "@/stores/prayerDraft";
import { usePickedVerses } from "@/stores/pickedVerses";

type userInfoParam = {
  userName: string; // 사용자가 입력한 이름. 로그인 대신 이 이름으로 사람을 구분한다
  setUserName: (data: string) => void;
  // 읽은 분량 목록(readKey 모양 "2026-12"). 달력의 읽음 표시에 쓴다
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

// 읽음 목록과 함께 쓰는 곳이 많아 여기서도 내보낸다
export { readKey } from "@/lib/planDays";

// 카톡에서 바깥 브라우저로 넘길 때 주소 끝(#name=)에 이름을 실어 보낸다(useTTS).
// 해시는 서버로 가지 않는다. 통계가 주소를 모으기 전에(모듈을 읽을 때) 바로 지운다
export const NAME_HASH = "name";
function takeNameFromHash(state: userInfoParam) {
  if (typeof window === "undefined") return;
  const name = new URLSearchParams(window.location.hash.slice(1)).get(NAME_HASH)?.trim();
  if (name === undefined) return;
  history.replaceState(null, "", window.location.pathname + window.location.search);
  // 이 브라우저에 이미 이름이 있으면 그대로 둔다
  if (name && !state.userName) state.setUserName(name);
}

// 사용자 이름과 읽음 기록. 이 기기에 저장한다
const useUserInfo = create<userInfoParam>()(
  persist(
    (set, get) => ({
      userName: "",
      setUserName: (userName: string) => {
        const prev = get().userName;
        if (prev === userName) return; // 같은 이름이면 아무것도 비우지 않는다
        // 이름이 바뀌면 앞사람의 담은 구절과 기도 초안도 비운다. 남겨 두면 새 이름의 기록으로 저장될 수 있다.
        // 처음 이름을 넣을 때는 이름 없이 담아 둔 구절과 초안을 살린다
        if (prev) {
          usePickedVerses.setState({ verses: {} });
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
      // 방금 기록한 분량을 서버를 다시 부르지 않고 바로 읽음으로 표시한다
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
      // 횟수를 올리면 useReadRecords가 기록을 다시 불러온다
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
      name: "userName", // localStorage 키
      onRehydrateStorage: (state) => {
        return () => {
          takeNameFromHash(state);
          state.setHasHydrated(true);
        };
      },
      storage: createJSONStorage(() => localStorage),
      // 이름과 읽음 목록만 저장한다. 불러오기 상태는 새로 열 때마다 처음부터
      partialize: ({ userName, completedIndexList }) => ({ userName, completedIndexList }),
      version: 1,
    },
  ),
);

export default useUserInfo;
