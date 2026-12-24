"use client";
import useUserNameStore from "@/stores/userNameStore";
import useStore from "@/hooks/useStore";
import { FormEvent, useEffect, useState } from "react";
import Modal from "./Modal";
import useDialogStore from "@/stores/dialogStore";
import { track } from "@/lib/browser/analytics";

// 이름을 넣거나 바꾸는 창. 로그인은 없고 이 이름으로만 기록을 구분한다
const LoginDialog: React.FC = () => {
  const { isOpen, dialogType, closeDialog } = useDialogStore();
  const isLoginOpen = isOpen && dialogType === "login";
  const userName = useStore(useUserNameStore, (state) => state.userName) || ""; // 지금 저장된 이름
  const [inputName, setInputName] = useState(""); // 칸에 치고 있는 이름
  const [isEmptyError, setIsEmptyError] = useState(false); // 빈 이름으로 넣으려 했는지
  const { setUserName } = useUserNameStore();

  // 열 때마다 지금 이름에서 시작한다 (지난번에 쓰다 만 글자를 남기지 않는다)
  useEffect(() => {
    if (!isLoginOpen) return;
    setInputName(userName);
    setIsEmptyError(false);
  }, [isLoginOpen, userName]);

  // form으로 받아 키보드의 "완료"로도 입력된다
  const enter = (e: FormEvent) => {
    e.preventDefault();
    const name = inputName.trim();
    if (!name) {
      setIsEmptyError(true);
      return;
    }
    setUserName(name);
    track({ name: "name_entered" });
    closeDialog();
  };

  return (
    <Modal open={isLoginOpen} title="누구 이름으로 기록할까요?" onClose={closeDialog}>
      <form onSubmit={enter} className="mt-4">
        <label htmlFor="userNameInput" className="text-base text-muted">
          이름
        </label>
        <input
          id="userNameInput"
          // Headless UI가 창을 열 때 여기로 포커스를 준다
          data-autofocus
          autoComplete="name"
          enterKeyHint="done"
          maxLength={50}
          value={inputName}
          onChange={(e) => {
            setInputName(e.target.value);
            setIsEmptyError(false);
          }}
          aria-invalid={isEmptyError}
          aria-describedby={isEmptyError ? "userNameError" : undefined}
          className="mt-1 block min-h-12 w-full rounded-md border border-muted px-3 text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        />
        {isEmptyError && (
          <p id="userNameError" role="alert" className="mt-2 text-base font-semibold text-danger">
            이름을 입력해 주세요.
          </p>
        )}
        <button
          type="submit"
          className="mt-4 min-h-14 w-full rounded-md bg-primary px-4 text-lg font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          이 이름으로 하기
        </button>
      </form>
    </Modal>
  );
};

export default LoginDialog;
