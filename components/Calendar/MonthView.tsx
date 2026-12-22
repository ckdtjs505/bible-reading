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
    formatDay={(_, date) => String(date.getDate())} // "5일"이 아니라 숫자만
    locale="ko-KR"
    calendarType="gregory" // 주를 일요일부터 시작한다
    next2Label={null} // 한 해씩 넘기는 « » 버튼은 뺀다
    prev2Label={null}
    prevLabel="<"
    nextLabel=">"
    prevAriaLabel="이전"
    nextAriaLabel="다음"
    showNeighboringMonth={false} // 앞뒤 달 날짜는 비워 둔다
    value={selectedDate}
    view={level}
    onViewChange={({ view }) => onLevelChange(view)}
    // 보여 줄 달의 1일. 바깥(anchorDate)에서 정한다
    activeStartDate={new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1)}
    onActiveStartDateChange={({ activeStartDate }) => activeStartDate && onMove(activeStartDate)}
    onClickDay={onSelect}
    // 읽을 말씀이 없는 날은 누를 수 없다
    tileDisabled={({ date, view }) => view === "month" && !transformToPlan(date, schedules)}
    // 날짜 칸 색(읽음, 오늘 등)
    tileClassName={({ date, view }) =>
      view === "month" ? getDayClassName(date, transformToPlan(date, schedules)) : null
    }
    // 함온성 데이에는 날짜 아래 '데이'를 붙인다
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
