import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CalendarViewState {
  isMonth: boolean; // true면 한 달, false면 한 주
  setIsMonth: (isMonth: boolean) => void;
}

// 달력 보기 방식. 처음엔 한 달, 그다음부터는 마지막에 고른 보기로 연다
export const useCalendarViewStore = create<CalendarViewState>()(
  persist(
    (set) => ({
      isMonth: true,
      setIsMonth: (isMonth) => set({ isMonth }),
    }),
    {
      name: "calendarView", // 이 기기 localStorage에 저장하는 키
    },
  ),
);
