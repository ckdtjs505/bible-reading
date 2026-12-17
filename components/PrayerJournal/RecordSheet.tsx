"use client";
import { ReactNode } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { CloseButton } from "@/components/dialogs/Modal";

type RecordSheetProps = {
  open: boolean;
  day: number;
  message: string;
  onClose: () => void;
  children: ReactNode;
};

// 기록한 뒤 화면 아래에서 올라오는 창. 기록 뒤에 나오는 것은 모두 여기에 두어 메인 화면 높이를 바꾸지 않는다
const RecordSheet = ({ open, day, message, onClose, children }: RecordSheetProps) => (
  <Dialog open={open} as="div" onClose={onClose} className="relative z-50 focus:outline-none">
    <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
      <div className="flex min-h-full items-end justify-center">
        <DialogPanel className="relative w-full max-w-md rounded-t-2xl bg-surface px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 text-center text-foreground motion-safe:animate-[sheet-up_250ms_ease-out]">
          <CloseButton onClose={onClose} />
          <DialogTitle className="px-10 text-xl font-bold [word-break:keep-all]">✓ {day}일차 기록 완료</DialogTitle>
          <p role="status" className="mt-2 text-base text-muted [word-break:keep-all]">
            {message}
          </p>
          <div className="mt-5 flex flex-col items-center gap-2">{children}</div>
        </DialogPanel>
      </div>
    </div>
  </Dialog>
);

export default RecordSheet;
