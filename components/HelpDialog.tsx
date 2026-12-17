"use client";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import useDialogStore from "@/stores/dialogStore";

// 함온성 기본 사용법 안내 창
const HelpDialog: React.FC = () => {
  const { isOpen, dialogType, closeDialog } = useDialogStore();
  const isHelpOpen = isOpen && dialogType === "help";

  return (
    <Dialog
      open={isHelpOpen}
      as="div"
      onClose={closeDialog}
      className="relative z-50 focus:outline-none"
    >
      <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="relative w-full max-w-md rounded-xl border bg-surface p-6 text-foreground">
            <DialogTitle className="pr-10 text-xl font-bold [word-break:keep-all]">
              함온성 사용법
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

            <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-relaxed [word-break:keep-all]">
              <li>달력에서 날짜를 고르면 그날 말씀이 나와요. 처음에는 오늘 말씀이 열려요.</li>
              <li>말씀을 읽거나 &apos;듣기&apos;를 눌러 들으세요. 글자 크기와 번역본은 &apos;설정&apos;에서 바꿔요.</li>
              <li>마음에 닿은 구절을 누르면 노랗게 담겨요. 다시 누르면 빠져요.</li>
              <li>맨 아래 &apos;기록하고 복사하기&apos;를 누른 뒤 카톡 단톡방에 붙여넣으세요.</li>
            </ol>

            <p className="mt-4 text-sm text-muted [word-break:keep-all]">
              밀린 말씀이 있으면 달력 아래에 &apos;이어 읽기&apos;가 나와요.
            </p>

            <button
              type="button"
              onClick={closeDialog}
              className="mt-5 min-h-12 w-full rounded-md bg-primary px-4 text-base font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              확인
            </button>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default HelpDialog;
