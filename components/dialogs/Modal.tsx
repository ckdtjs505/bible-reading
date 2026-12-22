"use client";
import { ReactNode } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";

// 창 오른쪽 위 X 버튼. 누르는 자리는 44px
export const CloseButton = ({ onClose }: { onClose: () => void }) => (
  <button
    type="button"
    onClick={onClose}
    aria-label="닫기"
    className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-md text-muted hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
  >
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  </button>
);

type ModalProps = {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  panelClassName?: string; // 창마다 너비 등을 바꿀 때 덧붙이는 클래스
  children: ReactNode;
};

// 화면 가운데 뜨는 창: 제목과 오른쪽 위 닫기 버튼
const Modal = ({ open, title, onClose, panelClassName = "", children }: ModalProps) => (
  // headlessui Dialog: 바깥을 누르거나 Esc를 누르면 onClose, 열린 동안 포커스를 창 안에 가둔다
  <Dialog open={open} as="div" onClose={onClose} className="relative z-50 focus:outline-none">
    {/* 반투명 검은 배경. 창이 화면보다 길면 이 안에서 스크롤된다 */}
    <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
      <div className="flex min-h-full items-center justify-center p-4">
        <DialogPanel
          className={`relative w-full max-w-md rounded-xl border bg-surface p-6 text-foreground ${panelClassName}`}
        >
          <DialogTitle className="pr-10 text-xl font-bold [word-break:keep-all]">{title}</DialogTitle>
          <CloseButton onClose={onClose} />
          {children}
        </DialogPanel>
      </div>
    </div>
  </Dialog>
);

export default Modal;
