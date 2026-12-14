"use client";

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

const goToVerses = () =>
  document
    .getElementById("verses")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

// 듣기 상태는 Verses 안에 있으므로 그쪽 버튼을 대신 눌러 준다 (이미 듣는 중이면 멈추지 않는다)
const listen = () => {
  goToVerses();
  document
    .querySelector<HTMLButtonElement>('#tts button[aria-label="말씀 듣기"]')
    ?.click();
};

// 첫 화면 맨 위: 고른 날(처음엔 오늘) 무엇을 읽는지 가장 크게 보여준다
const TodayReading = () => {
  const { currentPlan } = usePlans();
  const { openDialog } = useDialogStore();
  // 저장된 이름을 읽기 전에는 undefined
  const userName = useStore(useUserInfo, (state) => state.userName);
  const hasVerses = currentPlan?.verseRange.some(({ start }) => start > 0);

  return (
    <section id="todayReading" className="px-5 pb-6 pt-4">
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
      <div className="mt-4" aria-live="polite">
        {currentPlan ? (
          <>
            <p className="text-base text-gray-600">
              {formatPlanDate(currentPlan.date)}
              {currentPlan.daycount && ` · ${currentPlan.daycount}일차`}
            </p>
            {currentPlan.verseRange.map(({ book, start, end }, index) => (
              <p
                key={index}
                className="mt-1 text-[2rem] font-bold leading-tight [word-break:keep-all]"
              >
                {cleanBook(book)}{" "}
                <span className="whitespace-nowrap">{formatRange(start, end)}</span>
              </p>
            ))}
          </>
        ) : (
          <>
            <p className="text-2xl font-bold leading-snug">읽을 말씀이 없는 날이에요</p>
            <p className="mt-2 text-base text-gray-600">
              아래 달력에서 다른 날을 골라 읽을 수 있어요.
            </p>
          </>
        )}
      </div>
      {hasVerses && (
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={goToVerses}
            className="min-h-14 flex-[2] rounded-md bg-blue-600 px-4 text-lg font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            말씀 읽기
          </button>
          <button
            type="button"
            onClick={listen}
            className="min-h-14 flex-1 rounded-md bg-blue-50 px-4 text-lg font-bold text-blue-700 hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            듣기
          </button>
        </div>
      )}
    </section>
  );
};

export default TodayReading;
