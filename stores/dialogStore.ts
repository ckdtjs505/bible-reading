import { create } from "zustand";

// 띄울 수 있는 창: 이름 넣기, 내 말씀 모아보기, 받은 기도, 도움말. null이면 닫힘
type DialogType = "login" | "myWords" | "prayersForMe" | "help" | null;

interface DialogState {
  isOpen: boolean;
  dialogType: DialogType;
  openDialog: (type: DialogType) => void;
  closeDialog: () => void;
}

// 한 번에 창 하나만 연다. 새로 열면 앞의 창은 바뀐다. 저장하지 않아 새로 열면 닫혀 있다
const useDialogStore = create<DialogState>((set) => ({
  isOpen: false,
  dialogType: null,
  openDialog: (type) => set({ isOpen: true, dialogType: type }),
  closeDialog: () => set({ isOpen: false, dialogType: null }),
}));

export default useDialogStore;
