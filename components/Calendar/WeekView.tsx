import { formatPlan } from "@/lib/readingProgress";
import { addDays, isHamonsungDay, toDateKey, transformToPlan, WEEKDAYS } from "@/lib/planDays";
import { Plan, ScheduleItem } from "@/type/biblePlan";

const formatMonthDay = (date: Date) =>
  `${date.getMonth() + 1}월 ${date.getDate()}일`;

type Props = {
  schedules: ScheduleItem[];
  selectedDate: Date;
  // 보여줄 주의 일요일
  weekStart: Date;
  getDayClassName: (date: Date, plan: Plan | null) => string;
  onSelect: (date: Date) => void;
  onMove: (days: number) => void;
};

// 한 주 일정 목록
const WeekView = ({ schedules, selectedDate, weekStart, getDayClassName, onSelect, onMove }: Props) => {
  const weekEnd = addDays(weekStart, 6);
  const todayKey = toDateKey(new Date());
  const selectedKey = toDateKey(selectedDate);
  const week = WEEKDAYS.map((weekday, i) => {
    const date = addDays(weekStart, i);
    return { weekday, date, plan: transformToPlan(date, schedules), isMeeting: isHamonsungDay(date, schedules) };
  });

  return (
    <>
      <div className="react-calendar__navigation">
        <button type="button" aria-label="이전 주" onClick={() => onMove(-7)}>
          &lt;
        </button>
        <h2 className="flex flex-1 items-center justify-center" aria-live="polite">
          {formatMonthDay(weekStart)} –{" "}
          {weekStart.getMonth() === weekEnd.getMonth()
            ? `${weekEnd.getDate()}일`
            : formatMonthDay(weekEnd)}
        </h2>
        <button type="button" aria-label="다음 주" onClick={() => onMove(7)}>
          &gt;
        </button>
      </div>
      {week.some(({ plan, isMeeting }) => plan || isMeeting) ? (
        <ul>
          {week.map(({ weekday, date, plan, isMeeting }) => {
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
                  onClick={() => onSelect(date)}
                  className={`week-row ${dayClassName} ${isSelected ? "selected" : ""} ${key === todayKey ? "today" : ""}`}
                >
                  <span className="day-circle">{date.getDate()}</span>
                  <span className="week-row__weekday">{weekday}</span>
                  <span className="week-row__plan">
                    {plan ? formatPlan(plan) : isMeeting ? "함온성 데이" : "쉬는 날"}
                  </span>
                  {dayClassName.includes("read") && (
                    <span className="text-sm text-muted">읽음</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-8 text-center text-lg text-muted">
          이 주에는 읽을 말씀이 없어요.
        </p>
      )}
    </>
  );
};

export default WeekView;
