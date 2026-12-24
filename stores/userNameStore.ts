import { create } from "zustand";
import { persist } from "zustand/middleware";
import { usePrayerInputStore } from "@/stores/prayerInputStore";
import { usePickedVersesStore } from "@/stores/pickedVersesStore";

interface UserNameState {
  userName: string; // 사용자가 입력한 이름. 로그인 대신 이 이름으로 사람을 구분한다
  setUserName: (userName: string) => void;
}

// 사용자 이름. 이 기기에 저장한다
const useUserNameStore = create<UserNameState>()(
  persist(
    (set, get) => ({
      userName: "",
      setUserName: (userName) => {
        const prev = get().userName;
        if (prev === userName) return; // 같은 이름이면 아무것도 비우지 않는다
        // 이름이 바뀌면 앞사람의 담은 구절과 쓰던 기도도 비운다. 남겨 두면 새 이름의 기록으로 저장될 수 있다.
        // 처음 이름을 넣을 때는 이름 없이 담아 둔 구절과 쓰던 기도를 살린다
        if (prev) {
          usePickedVersesStore.setState({ verses: {} });
          usePrayerInputStore.setState({ inputs: {} });
        }
        set({ userName });
      },
    }),
    {
      name: "userName", // localStorage 키
      version: 1, // 바꾸면 기기에 저장된 이름이 사라진다
    },
  ),
);

// 카톡에서 바깥 브라우저로 넘길 때 주소 끝(#name=)에 이름을 실어 보낸다(useTTS).
// 해시는 서버로 가지 않는다. 통계가 주소를 모으기 전에(모듈을 읽을 때) 바로 지운다
export const NAME_HASH = "name";
const takeNameFromHash = () => {
  if (typeof window === "undefined") return;
  const name = new URLSearchParams(window.location.hash.slice(1)).get(NAME_HASH)?.trim();
  if (name === undefined) return;
  history.replaceState(null, "", window.location.pathname + window.location.search);
  // 이 브라우저에 이미 이름이 있으면 그대로 둔다
  const { userName, setUserName } = useUserNameStore.getState();
  if (name && !userName) setUserName(name);
};
takeNameFromHash();

export default useUserNameStore;
