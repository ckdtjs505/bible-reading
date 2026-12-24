import { Fragment } from "react";
import ApplyBanner, { APPLY_END } from "./ApplyBanner";
import { useSchedules } from "@/hooks/useSchedules";
import { isHamonsungDay } from "@/lib/planDays";
import { cleanBook, formatRange } from "@/lib/planText";
import { usePlanStore } from "@/stores/planStore";
import { Plan } from "@/type/biblePlan";

// "2026-1-5" → "1월 5일 월요일", 오늘이면 앞에 "오늘"을 붙인다
const formatPlanDate = (planDate: string) => {
  const [year, month, day] = planDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const text = date.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return date.toDateString() === new Date().toDateString() ? `오늘 ${text}` : text; // 같은 날이면 오늘
};

// 날짜와 읽을 본문
const PlanTitle = ({ plan }: { plan: Plan }) => {
  // 여러 권인 날은 글자를 줄여, 한 권인 날과 같은 높이에 담는다
  const textSize = plan.verseRange.length > 1 ? "text-lg" : "text-[1.75rem]";
  return (
    <>
      <p className="text-base text-muted">
        {formatPlanDate(plan.date)}
        {plan.daycount && ` · ${plan.daycount}일차`}
      </p>
      {/* 책마다 "창세기 1-3장"을 쉼표로 잇는다. 장 범위는 줄이 바뀌어도 쪼개지지 않게 */}
      <p className={`min-h-10 font-bold leading-tight [word-break:keep-all] ${textSize}`}>
        {plan.verseRange.map(({ book, start, end }, index) => (
          <Fragment key={index}>
            {index > 0 && ", "}
            {cleanBook(book)}{" "}
            <span className="whitespace-nowrap">{formatRange(start, end)}</span>
          </Fragment>
        ))}
      </p>
    </>
  );
};

// 고른 날에 맞는 안내 하나를 보여준다. 달력이 밀리지 않게 모두 높이가 같다
const DayMessage = () => {
  // 일정을 불러오기 전에는 undefined, 읽을 말씀이 없는 날은 null
  const { currentPlan } = usePlanStore();
  const { data: schedules } = useSchedules(String(new Date().getFullYear())); // 함온성 데이인지 보려고 올해 일정을 쓴다

  // 1) 아직 불러오는 중
  if (currentPlan === undefined) {
    return (
      <>
        <p className="text-base text-muted">오늘 말씀을 불러오는 중이에요</p>
        <div className="flex h-10 items-center">
          <div className="skeleton h-6 w-48 rounded-full" />
        </div>
      </>
    );
  }

  // 2) 읽을 말씀이 있는 날
  if (currentPlan) return <PlanTitle plan={currentPlan} />;

  // 읽을 말씀이 없는 날은 달력에서 고를 수 없어, 여기부터는 늘 오늘이다
  if (isHamonsungDay(new Date(), schedules ?? [])) {
    return (
      <>
        <p className="text-xl font-bold leading-10">오늘은 함온성 데이예요</p>
        <p className="text-base text-muted">온라인으로 함께 만나는 날이에요.</p>
      </>
    );
  }

  // 3) 신청 기간이면 다음 해 신청 안내
  if (new Date() < APPLY_END) return <ApplyBanner />;

  // 4) 그 밖의 빈 날
  return (
    <>
      <p className="text-xl font-bold leading-10">읽을 말씀이 없는 날이에요</p>
      <p className="text-base text-muted">달력에서 다른 날을 골라 보세요.</p>
    </>
  );
};

export default DayMessage;
