"use client";

import "./Calendar.css";
import React, { useEffect, useMemo, useState } from "react";
import MissedList from "./MissedList";
import MonthView, { type CalendarLevel } from "./MonthView";
import WeekView from "./WeekView";
import { addDays, dateNum, firstReadDate, transformToPlan } from "@/lib/planDays";
import { usePlans } from "@/stores/plan";
import { useCalendarView } from "@/stores/calendarView";
import useVerses from "@/stores/verses";
import useUserInfo, { readKey } from "@/stores/userInfo";
import useStore from "@/hooks/useStore";
import { useSchedules } from "@/hooks/useSchedules";
import { useCatchUp } from "@/hooks/useCatchUp";
import { track } from "@/lib/analytics";
import { Plan } from "@/type/biblePlan";

// 상태를 쥐고 세 화면(이어 읽기 목록, 한 달, 한 주) 중 하나를 보여준다
const Calendar: React.FC = () => {
  const hasHydrated = useStore(useVerses, (state) => state._hasHydrated);
  const { currentPlan, setCurrentPlan, startCatchUp } = usePlans();
  // 밀린 날이 있으면 "오늘" 옆에 이어 읽기 버튼을 둔다. 누르면 달력 자리에 이어 읽을 말씀 목록이 나온다
  const missed = useCatchUp()?.missed ?? [];
  const [showMissed, setShowMissed] = useState(false);
  // 다 읽으면 목록과 버튼이 함께 사라지고 달력으로 돌아간다
  const isShowingMissed = showMissed && missed.length > 0;
  const { completedIndexList, recordsError, retryRecords } = useUserInfo();
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  // 일정을 불러온 뒤 브라우저에서만 그려지므로 저장된 값을 바로 읽어도 SSR과 어긋나지 않는다
  const { isMonth, setIsMonth } = useCalendarView();
  // 달력 제목을 누르면 연·월을 고르는 화면으로 바뀐다
  const [monthLevel, setMonthLevel] = useState<CalendarLevel>("month");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  // 지금 펼쳐 놓은 주(또는 달)에 들어 있는 날짜
  const [anchorDate, setAnchorDate] = useState(() => new Date());

  const weekStart = addDays(anchorDate, -anchorDate.getDay());
  const weekEnd = addDays(weekStart, 6);
  const startYear = (isMonth ? anchorDate : weekStart).getFullYear();
  const endYear = (isMonth ? anchorDate : weekEnd).getFullYear();

  // 연말연시에는 한 주가 두 해에 걸친다
  const { data: startSchedules } = useSchedules(String(startYear));
  const { data: endSchedules } = useSchedules(String(endYear));
  const schedules = useMemo(
    () => [
      ...(startSchedules ?? []),
      ...(startYear === endYear ? [] : (endSchedules ?? [])),
    ],
    [startSchedules, endSchedules, startYear, endYear],
  );

  // 처음 열면 오늘 분량을 고른다
  const { data: todaySchedules } = useSchedules(String(new Date().getFullYear()));
  useEffect(() => {
    if (!hasHydrated || !todaySchedules) return;
    setCurrentPlan(transformToPlan(new Date(), todaySchedules));
  }, [hasHydrated, todaySchedules, setCurrentPlan]);

  // 카드나 기록 뒤 버튼이 다른 날을 열면 달력도 그날로 옮긴다
  const currentDate = currentPlan?.date;
  useEffect(() => {
    if (!currentDate) return;
    const [year, month, day] = currentDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    setSelectedDate(date);
    setAnchorDate(date);
    setMonthLevel("month");
  }, [currentDate]);

  const selectDate = (date: Date) => {
    setSelectedDate(date);
    setCurrentPlan(transformToPlan(date, schedules));
  };

  const toggleMissed = () => {
    if (!isShowingMissed) track({ name: "catch_up_clicked", from: "calendar" });
    setShowMissed(!isShowingMissed);
  };

  // 목록에서 고르면 이어 읽기로 열어, 기록 뒤 '다음 말씀 읽기'가 나오게 한다
  const readMissed = (plan: Plan, date: Date) => {
    setSelectedDate(date);
    startCatchUp(plan);
  };

  const goToToday = () => {
    const today = new Date();
    setAnchorDate(today);
    setMonthLevel("month");
    setSelectedDate(today);
    // 다른 해를 보고 있어도 올해 일정에서 찾는다
    setCurrentPlan(transformToPlan(today, todaySchedules ?? []));
  };

  const changeView = (nextIsMonth: boolean) => {
    setShowMissed(false);
    if (nextIsMonth === isMonth) return;
    // 한 달에서 고른 날이 보이는 달에 있으면 그 주로 돌아간다
    if (
      isMonth &&
      selectedDate.getFullYear() === anchorDate.getFullYear() &&
      selectedDate.getMonth() === anchorDate.getMonth()
    ) {
      setAnchorDate(selectedDate);
    }
    setIsMonth(nextIsMonth);
  };

  const getDayClassName = (date: Date, plan: Plan | null) =>
    [
      date.getDay() === 0 && "sunday",
      date.getDay() === 6 && "saturday",
      !plan && "no-plan",
      plan && completedIndexList.includes(readKey(plan.date, plan.index)) && "read",
    ]
      .filter(Boolean)
      .join(" ");

  // 달력 아래에 보여줄 이번 달 진행 상황. 중간에 들어온 사람은 처음 읽은 날부터 센다
  const firstRead = firstReadDate(schedules, completedIndexList);
  const daysInMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0).getDate();
  const monthPlans = Array.from({ length: daysInMonth }, (_, i) =>
    transformToPlan(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), i + 1), schedules),
  ).filter((plan): plan is Plan => plan !== null && (!firstRead || dateNum(plan.date) >= dateNum(firstRead)));
  const monthReadCount = monthPlans.filter(({ date, index }) => completedIndexList.includes(readKey(date, index))).length;

  return (
    <section className="border-b border-border px-3 pb-3" aria-label="읽기 일정">
      <div className="calendar-body">
        {isShowingMissed ? (
          <MissedList
            missed={missed}
            currentDate={currentDate}
            getDayClassName={getDayClassName}
            onSelect={readMissed}
          />
        ) : isMonth ? (
          <MonthView
            schedules={schedules}
            selectedDate={selectedDate}
            anchorDate={anchorDate}
            level={monthLevel}
            getDayClassName={getDayClassName}
            onSelect={selectDate}
            onMove={setAnchorDate}
            onLevelChange={setMonthLevel}
          />
        ) : (
          <WeekView
            schedules={schedules}
            selectedDate={selectedDate}
            weekStart={weekStart}
            getDayClassName={getDayClassName}
            onSelect={selectDate}
            onMove={(days) => setAnchorDate(addDays(anchorDate, days))}
          />
        )}
      </div>
      {/* 두 보기가 같은 줄을 같은 자리에 쓴다 */}
      <div className="flex min-h-11 items-center gap-1 pl-1 text-sm">
        <div className="flex min-w-0 flex-1 items-center gap-1 [word-break:keep-all]" aria-live="polite">
          {recordsError && userName ? (
            <button
              type="button"
              onClick={retryRecords}
              aria-label="읽은 날을 못 불러왔어요. 다시 시도"
              className="flex min-h-11 items-center rounded-md px-1 text-left text-danger underline underline-offset-4 hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="sr-only">읽은 날을 못 불러왔어요. </span>
              읽은 날 다시 불러오기
            </button>
          ) : (
            monthPlans.length > 0 && (
              <>
                {/* 달력의 읽은 날과 같은 색이라 색 설명을 겸한다 */}
                <span className="h-4 w-4 shrink-0 rounded-full bg-read" />
                <span>
                  {anchorDate.getMonth() + 1}월 읽은 날{" "}
                  <span className="whitespace-nowrap">
                    <strong>{monthReadCount}</strong>/{monthPlans.length}일
                  </span>
                </span>
              </>
            )
          )}
        </div>
        <button
          type="button"
          aria-label="오늘로 가기"
          onClick={goToToday}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-md px-1.5 underline underline-offset-4 hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="h-4 w-4 rounded-full bg-today" />
          오늘
        </button>
        {missed.length > 0 && (
          <button
            type="button"
            aria-pressed={isShowingMissed}
            onClick={toggleMissed}
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-md px-1.5 underline underline-offset-4 hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {/* "오늘" 점과 짝을 맞춘 원. 목록을 열면 채운다 */}
            <span
              className={`h-4 w-4 rounded-full border-2 border-primary ${isShowingMissed ? "bg-primary" : ""}`}
            />
            이어 읽기
          </button>
        )}
        <div
          role="group"
          aria-label="달력 보기 방식"
          className="flex h-11 shrink-0 rounded-md bg-surface-muted p-0.5"
        >
          {[
            { label: "한 주", value: false },
            { label: "한 달", value: true },
          ].map(({ label, value }) => (
            <button
              key={label}
              type="button"
              aria-pressed={!isShowingMissed && isMonth === value}
              onClick={() => changeView(value)}
              className={`h-full w-11 rounded text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                !isShowingMissed && isMonth === value ? "bg-surface text-primary" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Calendar;
