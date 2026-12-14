"use client";

import "./Calendar.css";
import { Calendar as RCalendar } from "react-calendar";
import React, { useEffect, useMemo, useState } from "react";
import { cleanBook, formatRange } from "@/components/TodayReading";
import { usePlans } from "@/stores/plan";
import { useCalendarView } from "@/stores/calendarView";
import useVerses from "@/stores/verses";
import useUserInfo from "@/stores/userInfo";
import useStore from "@/stores/useStore";
import { useSchedules } from "@/hooks/useSchedules";
import { Plan, ScheduleItem } from "@/type/biblePlan";

// 일정의 date와 같은 모양(0을 채우지 않음): 2026-1-5
const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const formatMonthDay = (date: Date) =>
  `${date.getMonth() + 1}월 ${date.getDate()}일`;

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const transformToPlan = (date: Date, schedules: ScheduleItem[]): Plan | null => {
  const dailyItems = schedules.filter((item) => item.date === toDateKey(date));

  if (dailyItems.length === 0) return null;

  return dailyItems.reduce<Plan>(
    (acc, val) => {
      return {
        index: val.index,
        daycount: val.daycount,
        date: val.date,
        lang: val.lang,
        verseRange: [
          ...acc.verseRange,
          {
            book: val.book,
            start: Number(val.start),
            end: Number(val.end),
          },
        ],
        img: val.img,
        videoId: val.videoId,
      };
    },
    {
      index: "-1",
      daycount: "",
      date: "",
      lang: "",
      verseRange: [],
      img: "",
      videoId: "",
    }
  );
};

// 줄이 바뀌어도 책 이름과 장은 떨어지지 않게 붙임 공백을 쓴다
const formatPlan = (plan: Plan) =>
  plan.verseRange
    .map(({ book, start, end }) => `${cleanBook(book)} ${formatRange(start, end)}`.trim().replaceAll(" ", "\u00a0"))
    .join(", ");

// 한 달 달력과 한 주 일정을 위쪽 버튼으로 오간다
const Calendar: React.FC = () => {
  const hasHydrated = useStore(useVerses, (state) => state._hasHydrated);
  const { setCurrentPlan } = usePlans();
  const { completedIndexList } = useUserInfo();
  // 일정을 불러온 뒤 브라우저에서만 그려지므로 저장된 값을 바로 읽어도 SSR과 어긋나지 않는다
  const { isMonth, setIsMonth } = useCalendarView();
  // 달력 제목을 누르면 연·월을 고르는 화면으로 바뀐다
  const [monthView, setMonthView] =
    useState<React.ComponentProps<typeof RCalendar>["view"]>("month");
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
    if (!hasHydrated || !todaySchedules?.length) return;
    setCurrentPlan(transformToPlan(new Date(), todaySchedules));
  }, [hasHydrated, todaySchedules, setCurrentPlan]);

  const selectDate = (date: Date) => {
    setSelectedDate(date);
    setCurrentPlan(transformToPlan(date, schedules));
  };

  const goToToday = () => {
    const today = new Date();
    setAnchorDate(today);
    setMonthView("month");
    setSelectedDate(today);
    // 다른 해를 보고 있어도 올해 일정에서 찾는다
    setCurrentPlan(transformToPlan(today, todaySchedules ?? []));
  };

  const changeView = (nextIsMonth: boolean) => {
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
      plan && completedIndexList.includes(plan.index) && "read",
    ]
      .filter(Boolean)
      .join(" ");

  const todayKey = toDateKey(new Date());
  const selectedKey = toDateKey(selectedDate);
  const week = WEEKDAYS.map((weekday, i) => {
    const date = addDays(weekStart, i);
    return { weekday, date, plan: transformToPlan(date, schedules) };
  });

  // 한 달 화면 아래에 보여줄 이번 달 진행 상황
  const daysInMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0).getDate();
  const monthPlans = isMonth
    ? Array.from({ length: daysInMonth }, (_, i) =>
        transformToPlan(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), i + 1), schedules),
      ).filter((plan) => plan !== null)
    : [];
  const monthReadCount = monthPlans.filter(({ index }) => completedIndexList.includes(index)).length;

  return (
    <section className="border-b border-gray-200 px-3 pb-3" aria-label="읽기 일정">
      <div className="calendar-body">
        {/* 이동 줄 오른쪽 끝에 겹쳐 둔다. 한 달 화면의 이동 줄은 react-calendar가 그려서 안에 넣을 수 없다 */}
        <div
          role="group"
          aria-label="달력 보기 방식"
          className="calendar-view-switch"
        >
          {[
            { label: "한 주", value: false },
            { label: "한 달", value: true },
          ].map(({ label, value }) => (
            <button
              key={label}
              type="button"
              aria-pressed={isMonth === value}
              onClick={() => changeView(value)}
              className={`h-full w-11 rounded text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 ${
                isMonth === value ? "bg-white text-blue-700" : "text-gray-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isMonth ? (
          <>
            <RCalendar
              formatDay={(_, date) => String(date.getDate())}
              locale="ko-KR"
              calendarType="gregory"
              next2Label={null}
              prev2Label={null}
              prevLabel="<"
              nextLabel=">"
              prevAriaLabel="이전"
              nextAriaLabel="다음"
              showNeighboringMonth={false}
              value={selectedDate}
              view={monthView}
              onViewChange={({ view }) => setMonthView(view)}
              activeStartDate={new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1)}
              onActiveStartDateChange={({ activeStartDate }) =>
                activeStartDate && setAnchorDate(activeStartDate)
              }
              onClickDay={selectDate}
              tileDisabled={({ date, view }) =>
                view === "month" && !transformToPlan(date, schedules)
              }
              tileClassName={({ date, view }) =>
                view === "month"
                  ? getDayClassName(date, transformToPlan(date, schedules))
                  : null
              }
            />
            <div className="flex min-h-10 items-center justify-between gap-2 px-1 text-base">
              <p aria-live="polite">
                {monthPlans.length > 0 && (
                  <>
                    {anchorDate.getMonth() + 1}월 읽은 날{" "}
                    <strong>{monthReadCount}</strong>/{monthPlans.length}일
                  </>
                )}
              </p>
              <ul className="flex shrink-0 gap-1 text-sm text-gray-600">
                <li>
                  <button
                    type="button"
                    aria-label="오늘로 가기"
                    onClick={goToToday}
                    className="flex min-h-10 items-center gap-1 rounded-md px-2 underline underline-offset-4 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    <span className="h-4 w-4 rounded-full bg-[#ffff76]" />
                    오늘
                  </button>
                </li>
                <li className="flex items-center gap-1">
                  <span className="h-4 w-4 rounded-full bg-[#cbf1f5]" />
                  읽음
                </li>
              </ul>
            </div>
          </>
        ) : (
          <>
            <div className="react-calendar__navigation">
              <button
                type="button"
                aria-label="이전 주"
                onClick={() => setAnchorDate(addDays(anchorDate, -7))}
              >
                &lt;
              </button>
              <h2 className="flex flex-1 items-center justify-center" aria-live="polite">
                {formatMonthDay(weekStart)} –{" "}
                {weekStart.getMonth() === weekEnd.getMonth()
                  ? `${weekEnd.getDate()}일`
                  : formatMonthDay(weekEnd)}
              </h2>
              <button
                type="button"
                aria-label="다음 주"
                onClick={() => setAnchorDate(addDays(anchorDate, 7))}
              >
                &gt;
              </button>
            </div>
            {week.some(({ plan }) => plan) ? (
              <ul>
                {week.map(({ weekday, date, plan }) => {
                  const key = toDateKey(date);
                  const isSelected = key === selectedKey;
                  const dayClassName = getDayClassName(date, plan);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        disabled={!plan}
                        aria-pressed={isSelected}
                        aria-current={key === todayKey ? "date" : undefined}
                        onClick={() => selectDate(date)}
                        className={`week-row ${dayClassName} ${isSelected ? "selected" : ""} ${key === todayKey ? "today" : ""}`}
                      >
                        <span className="day-circle">{date.getDate()}</span>
                        <span className="week-row__weekday">{weekday}</span>
                        <span className="week-row__plan">
                          {plan ? formatPlan(plan) : "쉬는 날"}
                        </span>
                        {dayClassName.includes("read") && (
                          <span className="text-sm text-gray-600">읽음</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-8 text-center text-lg text-gray-600">
                이 주에는 읽을 말씀이 없어요.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default Calendar;
