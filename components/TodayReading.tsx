"use client";

import { Fragment } from "react";
import ApplyBanner, { APPLY_END } from "@/components/ApplyBanner";
import { useSchedules } from "@/hooks/useSchedules";
import { isHamonsungDay } from "@/lib/planDays";
import { cleanBook, formatRange } from "@/lib/readingProgress";
import useDialogStore from "@/stores/dialogStore";
import { usePlans } from "@/stores/plan";
import useStore from "@/stores/useStore";
import useUserInfo from "@/stores/userInfo";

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
  const { data: schedules } = useSchedules(String(new Date().getFullYear()));
  // 저장된 이름을 읽기 전에는 undefined
  const userName = useStore(useUserInfo, (state) => state.userName);

  return (
    <section id="todayReading" className="px-5 pb-3 pt-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <div className="flex shrink-0 items-center gap-2">
          <h1 className="shrink-0 text-base font-semibold text-muted">함온성</h1>
          <button
            type="button"
            onClick={() => openDialog("help")}
            className="min-h-11 shrink-0 rounded-md px-1 text-sm text-muted underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            사용법
          </button>
        </div>
        {userName !== undefined && (
          <button
            type="button"
            onClick={() => openDialog("login")}
            className="ph-no-capture flex min-h-11 min-w-0 items-center rounded-md px-2 text-base hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {userName ? (
              <>
                <span className="truncate font-bold">{userName}</span>
                <span className="shrink-0">&nbsp;님</span>
                <span className="ml-2 shrink-0 text-sm text-muted underline underline-offset-4">
                  바꾸기
                </span>
              </>
            ) : (
              <span className="shrink-0 font-bold text-primary">이름 입력하기</span>
            )}
          </button>
        )}
      </div>
      <div className="mt-1" aria-live="polite">
        {currentPlan === undefined ? (
          <>
            {/* 말씀이 있는 날과 높이가 같다 */}
            <p className="text-base text-muted">오늘 말씀을 불러오는 중이에요</p>
            <div className="flex h-10 items-center">
              <div className="skeleton h-6 w-48 rounded-full" />
            </div>
          </>
        ) : currentPlan ? (
          <>
            <p className="text-base text-muted">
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
        ) : isHamonsungDay(new Date(), schedules ?? []) ? (
          <>
            {/* 말씀이 있는 날과 높이가 같다. 읽을 말씀이 없는 날은 고를 수 없어 여기는 늘 오늘이다 */}
            <p className="text-xl font-bold leading-10">오늘은 함온성 데이예요</p>
            <p className="text-base text-muted">온라인으로 함께 만나는 날이에요.</p>
          </>
        ) : new Date() < APPLY_END ? (
          <ApplyBanner />
        ) : (
          <>
            {/* 말씀이 있는 날과 높이가 같다 */}
            <p className="text-xl font-bold leading-10">읽을 말씀이 없는 날이에요</p>
            <p className="text-base text-muted">달력에서 다른 날을 골라 보세요.</p>
          </>
        )}
      </div>
    </section>
  );
};

export default TodayReading;
