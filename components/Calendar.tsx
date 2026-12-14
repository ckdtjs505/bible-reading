"use client";

import "./Calendar.css";
import { Calendar as RCalendar } from "react-calendar";
import React, { useEffect, useState } from "react";
import { usePlans } from "@/stores/plan";
import useVerses from "@/stores/verses";
import useUserInfo from "@/stores/userInfo";
import useStore from "@/stores/useStore";
import { useSchedules } from "@/hooks/useSchedules";
import { Plan, ScheduleItem } from "@/type/biblePlan";

const transformToPlan = (date: Date, schedules: ScheduleItem[]): Plan | null => {
  const formattedDate = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const dailyItems = schedules.filter((item) => item.date === formattedDate);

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

const formatRange = (start: string | number, end: string | number) => {
  if (!Number(start) || !Number(end)) return "";
  return Number(start) === Number(end) ? `${start}장` : `${start}-${end}장`;
};

// "2026-1-5" → "1월 5일 월요일"
const formatPlanDate = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
};

const cleanBook = (book: string) => book.replace(/\\n|\n/g, "");

// 좁은 칸에서 "고린도전/서"처럼 잘리지 않게 뜻 단위로 나눈다: 고린도/전서, 요한/계시록
const splitBook = (book: string) => {
  const name = cleanBook(book);
  return name.length < 5
    ? [name]
    : name.split(/(?=전서$|후서$|계시록$|애가$)/);
};

// 한 칸에 네 글자까지는 큰 글씨로, 그보다 긴 줄만 조금 작게
const TileLine = ({ text, max = 4 }: { text: string; max?: number }) => (
  <span className={text.length > max ? "tile-line tile-line--long" : "tile-line"}>
    {text}
  </span>
);

const Calendar: React.FC = () => {
  const hasHydrated = useStore(useVerses, (state) => state._hasHydrated);
  const { currentPlan, setCurrentPlan } = usePlans();
  const { completedIndexList } = useUserInfo();
  const [activeStartDate, setActiveStartDate] = useState(new Date());

  const { data: schedules = [] } = useSchedules(String(activeStartDate.getFullYear()));

  const handleActiveStartDateChange = ({ activeStartDate, view }: { activeStartDate: Date | null, view: string }) => {
    if (view === 'month' && activeStartDate) {
      setActiveStartDate(activeStartDate);
    }
  };

  const handleClickDay = (date: Date) => {
    const plan = transformToPlan(date, schedules);
    setCurrentPlan(plan);
  };

  const tileContent = ({ date, view }: { date: Date; view: string }) => {
    if (view !== "month") return;

    const formattedDate = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const targetPlan = (schedules || []).filter((p) => p.date === formattedDate);

    if (targetPlan.length === 0) return;

    // 칸 높이가 일정하도록, 여러 권 읽는 날은 장 범위 없이 책 이름만 줄마다 보여준다
    if (targetPlan.length > 1) {
      return (
        <div>
          {targetPlan.map(({ book }, index) => (
            <TileLine key={index} text={cleanBook(book)} />
          ))}
        </div>
      );
    }

    const [{ book, start, end }] = targetPlan;
    return (
      <div>
        {splitBook(book).map((text) => (
          <TileLine key={text} text={text} />
        ))}
        <TileLine text={formatRange(start, end)} max={6} />
      </div>
    );
  };

  const handleTileClassName = ({
    date,
    view,
  }: {
    date: Date;
    view: string;
  }) => {
    if (view !== "month") return;
    let className: string = "";

    const day = date.getDay() + 1;
    if (day === 1) {
      className = className + " sunday";
    }
    if (day === 7) {
      className = className + " saturday";
    }

    const formattedDate = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const planItem = (schedules || []).findLast((p) => p.date === formattedDate);

    if (planItem) {
      if (completedIndexList.includes(planItem.index))
        className = className + " active";
    }

    return className;
  };

  useEffect(() => {
    if (!hasHydrated || schedules.length === 0) {
      return;
    }
    // Attempt to set plan for today if available
    const today = new Date();
    const plan = transformToPlan(today, schedules);
    if (schedules[0]?.year === String(today.getFullYear())) {
      setCurrentPlan(plan);
    }
  }, [hasHydrated, schedules, setCurrentPlan]);

  return (
    <div className="flex justify-center flex-col font-bold">
      <RCalendar
        formatDay={(_, date) => {
          return date
            .toLocaleString("ko-KR", { day: "2-digit" })
            .replace("일", "");
        }}
        locale="ko-KR"
        calendarType="gregory"
        showWeekNumbers={false}
        next2Label={""}
        prev2Label={""}
        prevLabel={"<"}
        nextLabel={">"}
        showNeighboringMonth={false}
        tileContent={tileContent}
        onClickDay={handleClickDay}
        tileClassName={handleTileClassName}
        onActiveStartDateChange={handleActiveStartDateChange}
      ></RCalendar>

      {/* 칸 안의 작은 글씨를 읽기 어려워도 고른 날의 분량은 크게 보이도록 */}
      {currentPlan && (
        <div className="px-4 pt-4 text-center" aria-live="polite">
          <p className="text-base font-medium text-gray-600">
            {formatPlanDate(currentPlan.date)}
            {currentPlan.daycount && ` · ${currentPlan.daycount}일차`}
          </p>
          {currentPlan.verseRange.map(({ book, start, end }, index) => (
            <p key={index} className="text-2xl leading-snug">
              {cleanBook(book)} {formatRange(start, end)}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

export default Calendar;
