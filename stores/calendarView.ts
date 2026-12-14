import { create } from "zustand";
import { persist } from "zustand/middleware";

type CalendarView = {
  isMonth: boolean;
  setIsMonth: (isMonth: boolean) => void;
};

// 달력 보기 방식. 처음엔 한 달, 그다음부터는 마지막에 고른 보기로 연다
export const useCalendarView = create<CalendarView>()(
  persist(
    (set) => ({
      isMonth: true,
      setIsMonth: (isMonth) => set({ isMonth }),
    }),
    {
      name: "calendarView",
    },
  ),
);
