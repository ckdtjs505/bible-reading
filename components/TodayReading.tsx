"use client";

import { Fragment } from "react";
import useDialogStore from "@/stores/dialogStore";
import { usePlans } from "@/stores/plan";
import useStore from "@/stores/useStore";
import useUserInfo from "@/stores/userInfo";

export const formatRange = (start: string | number, end: string | number) => {
  if (!Number(start) || !Number(end)) return "";
  return Number(start) === Number(end) ? `${start}장` : `${start}-${end}장`;
};

export const cleanBook = (book: string) => book.replace(/\\n|\n/g, "");

// "2026-1-5" → "1월 5일 월요일", 오늘이면 앞에 "오늘"을 붙인다
const formatPlanDate = (planDate: string) => {
  const [year, month, day] = planDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const text = date.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return date.toDateString() === new Date().toDateString() ? `오늘 ${text}` : text;
};

// 첫 화면 맨 위: 고른 날(처음엔 오늘) 무엇을 읽는지 가장 크게 보여준다
const TodayReading = () => {
  const { currentPlan } = usePlans();
  const { openDialog } = useDialogStore();
  // 저장된 이름을 읽기 전에는 undefined
  const userName = useStore(useUserInfo, (state) => state.userName);

  return (
    <section id="todayReading" className="px-5 pb-3 pt-2">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="shrink-0 text-base font-semibold text-gray-600">함온성</h1>
        {userName !== undefined && (
          <button
            type="button"
            onClick={() => openDialog("login")}
            className="flex min-h-11 min-w-0 items-center rounded-md px-2 text-base hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
          >
            {userName ? (
              <>
                <span className="truncate font-bold">{userName}</span>
                <span className="shrink-0">&nbsp;님</span>
                <span className="ml-2 shrink-0 text-sm text-gray-600 underline underline-offset-4">
                  바꾸기
                </span>
              </>
            ) : (
              <span className="font-bold text-blue-700">이름 입력하기</span>
            )}
          </button>
        )}
      </div>
      <div className="mt-1" aria-live="polite">
        {currentPlan ? (
          <>
            <p className="text-base text-gray-600">
              {formatPlanDate(currentPlan.date)}
              {currentPlan.daycount && ` · ${currentPlan.daycount}일차`}
            </p>
            {/* 여러 권인 날은 글자를 줄여, 한 권인 날과 같은 높이에 담는다 */}
            <p
              className={`min-h-10 font-bold leading-tight [word-break:keep-all] ${
                currentPlan.verseRange.length > 1 ? "text-lg" : "text-[1.75rem]"
              }`}
            >
              {currentPlan.verseRange.map(({ book, start, end }, index) => (
                <Fragment key={index}>
                  {index > 0 && ", "}
                  {cleanBook(book)}{" "}
                  <span className="whitespace-nowrap">{formatRange(start, end)}</span>
                </Fragment>
              ))}
            </p>
          </>
        ) : (
          <>
            {/* 말씀이 있는 날과 높이가 같다 */}
            <p className="text-xl font-bold leading-10">읽을 말씀이 없는 날이에요</p>
            <p className="text-base text-gray-600">달력에서 다른 날을 골라 보세요.</p>
          </>
        )}
      </div>
    </section>
  );
};

export default TodayReading;
