import { create } from "zustand";

// 띄울 수 있는 창: 이름 넣기, 내 말씀 모아보기, 받은 기도, 도움말
type Dialog = "login" | "myWords" | "prayersForMe" | "help";

interface DialogState {
  dialog: Dialog | null; // 지금 열린 창. null이면 닫힘
  openDialog: (dialog: Dialog) => void;
  closeDialog: () => void;
}

// 한 번에 창 하나만 연다. 새로 열면 앞의 창은 바뀐다. 저장하지 않아 새로 열면 닫혀 있다
export const useDialogStore = create<DialogState>((set) => ({
  dialog: null,
  openDialog: (dialog) => set({ dialog }),
  closeDialog: () => set({ dialog: null }),
}));
