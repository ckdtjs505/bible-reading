import { Calendar as RCalendar } from "react-calendar";
import { isHamonsungDay, transformToPlan } from "@/lib/planDays";
import { Plan, ScheduleItem } from "@/type/biblePlan";

// month면 날짜를, year 등이면 연·월을 고르는 화면이다
export type CalendarLevel = React.ComponentProps<typeof RCalendar>["view"];

type Props = {
  schedules: ScheduleItem[];
  selectedDate: Date;
  // 이 날짜가 든 달을 보여준다
  anchorDate: Date;
  level: CalendarLevel;
  getDayClassName: (date: Date, plan: Plan | null) => string;
  onSelect: (date: Date) => void;
  onMove: (date: Date) => void;
  onLevelChange: (level: CalendarLevel) => void;
};

// 한 달 달력. 달력 그리기는 react-calendar가 맡는다
const MonthView = ({
  schedules,
  selectedDate,
  anchorDate,
  level,
  getDayClassName,
  onSelect,
  onMove,
  onLevelChange,
}: Props) => (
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
    view={level}
    onViewChange={({ view }) => onLevelChange(view)}
    activeStartDate={new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1)}
    onActiveStartDateChange={({ activeStartDate }) => activeStartDate && onMove(activeStartDate)}
    onClickDay={onSelect}
    tileDisabled={({ date, view }) => view === "month" && !transformToPlan(date, schedules)}
    tileClassName={({ date, view }) =>
      view === "month" ? getDayClassName(date, transformToPlan(date, schedules)) : null
    }
    tileContent={({ date, view }) =>
      view === "month" && isHamonsungDay(date, schedules) ? (
        <span className="meeting-label">
          <span className="sr-only">함온성 </span>데이
        </span>
      ) : null
    }
  />
);

export default MonthView;
