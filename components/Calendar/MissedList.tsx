import { formatPlan } from "@/lib/dailyPlan";
import { WEEKDAYS } from "@/lib/date";
import { DailyPlan } from "@/type/biblePlan";

type Props = {
  missed: DailyPlan[];
  // 지금 본문에 열려 있는 날
  currentDate?: string;
  getDayClassName: (date: Date, plan: DailyPlan | null) => string;
  onSelect: (plan: DailyPlan, date: Date) => void;
};

// 달력 자리에 나오는 "이어 읽을 말씀" 목록
const MissedList = ({ missed, currentDate, getDayClassName, onSelect }: Props) => (
  <>
    <div className="react-calendar__navigation">
      <h2 className="flex flex-1 items-center justify-center">이어 읽을 말씀</h2>
    </div>
    {/* 한 주 화면 높이를 넘으면 목록 안에서 스크롤해, 아래 말씀이 밀리지 않는다 */}
    <ul className="max-h-[19.25rem] overflow-y-auto">
      {missed.map((plan) => {
        // "2026-1-5"를 Date로(월은 0부터)
        const [year, month, day] = plan.date.split("-").map(Number);
        const date = new Date(year, month - 1, day);
        const isSelected = plan.date === currentDate;
        return (
          <li key={plan.date}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(plan, date)}
              className={`week-row ${getDayClassName(date, plan)} ${isSelected ? "selected" : ""}`}
            >
              <span className="shrink-0 whitespace-nowrap font-semibold">
                {month}월 {day}일
              </span>
              <span className="week-row__weekday">{WEEKDAYS[date.getDay()]}</span>
              <span className="week-row__plan">{formatPlan(plan)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </>
);

export default MissedList;
