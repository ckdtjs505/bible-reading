"use client";
import useUserInfo from "@/stores/userInfo";
import useStore from "@/stores/useStore";
import { FormEvent, useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import useDialogStore from "@/stores/dialogStore";
import { track } from "@/lib/analytics";

const LoginDialog: React.FC = () => {
  const { isOpen, dialogType, closeDialog } = useDialogStore();
  const isLoginOpen = isOpen && dialogType === "login";
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const [inputName, setInputName] = useState("");
  const [isEmptyError, setIsEmptyError] = useState(false);
  const { setUserName } = useUserInfo();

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
    <Dialog
      open={isLoginOpen}
      as="div"
      onClose={closeDialog}
      className="relative z-50 focus:outline-none"
    >
      <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="relative w-full max-w-md rounded-xl border bg-surface p-6">
            <DialogTitle className="pr-10 text-xl font-bold [word-break:keep-all]">
              누구 이름으로 기록할까요?
            </DialogTitle>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="닫기"
              className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-md text-muted hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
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
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default LoginDialog;
