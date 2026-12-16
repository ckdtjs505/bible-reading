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
          <DialogPanel className="w-full max-w-md rounded-xl border bg-surface p-6">
            <DialogTitle className="text-xl font-bold [word-break:keep-all]">
              누구 이름으로 기록할까요?
            </DialogTitle>
            <p className="mt-2 text-base text-muted [word-break:keep-all]">
              읽음과 기도를 공동체 현황에 남길 때 쓰는 이름이에요.
            </p>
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
              <button
                type="button"
                onClick={closeDialog}
                className="mt-2 min-h-11 w-full rounded-md px-4 text-base text-muted hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                닫기
              </button>
              <p className="mt-3 text-center text-sm text-muted">서비스 개선을 위해 익명 사용 통계를 모읍니다</p>
            </form>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default LoginDialog;
