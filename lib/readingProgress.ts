import type { Plan } from "@/type/biblePlan";
import { dateNum } from "./planDays.ts";

export type ReadingDay = { date: string; daycount: string };
export type MemberProgress = {
  name: string;
  // days 배열에서의 위치
  completedDays: number[];
  lastActive: string;
};

type ScheduleRow = { index: string; date: string; daycount: string };
type RecordRow = { name: string; index: string; recordedAt: Date };

// 일차는 한 해 안에서도 1부터 다시 시작하므로 날짜로 하루를 구분한다.
// 여러 권을 읽는 날은 일정이 여러 줄이지만 하루로 센다.
export const buildProgress = (
  schedules: ScheduleRow[],
  records: RecordRow[],
  formatDate: (date: Date) => string,
) => {
  const days: ReadingDay[] = [];
  const dayOfDate = new Map<string, number>();
  const dayOfIndex = new Map<string, number>();

  [...schedules]
    .sort((a, b) => Number(a.index) - Number(b.index))
    .forEach(({ index, date, daycount }) => {
      if (!dayOfDate.has(date)) {
        dayOfDate.set(date, days.length);
        days.push({ date, daycount });
      }
      dayOfIndex.set(index, dayOfDate.get(date)!);
    });

  const byName = new Map<string, { completed: Set<number>; last: Date }>();
  records.forEach(({ name, index, recordedAt }) => {
    const member = byName.get(name) ?? { completed: new Set<number>(), last: recordedAt };
    const day = dayOfIndex.get(index);
    if (day !== undefined) member.completed.add(day);
    if (recordedAt > member.last) member.last = recordedAt;
    byName.set(name, member);
  });

  const members: MemberProgress[] = [...byName]
    .map(([name, { completed, last }]) => ({
      name,
      completedDays: [...completed].sort((a, b) => a - b),
      lastActive: formatDate(last),
    }))
    .sort((a, b) => b.completedDays.length - a.completedDays.length || a.name.localeCompare(b.name, "ko"));

  return { days, members };
};

export const formatRange = (start: string | number, end: string | number) => {
  if (!Number(start) || !Number(end)) return "";
  return Number(start) === Number(end) ? `${start}장` : `${start}-${end}장`;
};

export const cleanBook = (book: string) => book.replace(/\\n|\n/g, "");

// 줄이 바뀌어도 책 이름과 장은 떨어지지 않게 붙임 공백을 쓴다
export const formatPlan = (plan: Plan) =>
  plan.verseRange
    .map(({ book, start, end }) => `${cleanBook(book)} ${formatRange(start, end)}`.trim().replaceAll(" ", "\u00a0"))
    .join(", ");

const STOPPED_FROM = 3;
const STOPPED_TO = 12; // 월~토 두 주

// 오늘은 아직 읽을 수 있으므로 놓친 날로 세지 않는다
export const buildOverview = (days: ReadingDay[], members: MemberProgress[], today: string) => {
  const todayKey = dateNum(today);
  const keys = days.map(({ date }) => dateNum(date));
  const counts = days.map(() => 0);
  members.forEach(({ completedDays }) => completedDays.forEach((day) => counts[day]++));

  const pastDays = keys.filter((key) => key < todayKey).length;
  const withMissed = members.map((member) => {
    const last = dateNum(member.lastActive);
    // 미리 읽어 둔 날은 놓친 날이 아니다
    const done = new Set(member.completedDays);
    return { ...member, missed: keys.filter((key, i) => key > last && key < todayKey && !done.has(i)).length };
  });
  const reading = withMissed.filter(({ missed }) => missed < STOPPED_FROM);
  const todayIndex = keys.indexOf(todayKey);

  return {
    recentDays: days
      .map((day, i) => ({ ...day, count: counts[i] }))
      .filter((_, i) => keys[i] <= todayKey)
      .slice(-STOPPED_TO)
      .reverse(),
    todayCount: todayIndex === -1 ? null : counts[todayIndex],
    waiting: todayIndex === -1 ? [] : reading.filter((m) => !m.completedDays.includes(todayIndex)).map((m) => m.name),
    readingCount: reading.length,
    stopped: withMissed
      .filter(({ missed }) => missed >= STOPPED_FROM && missed <= STOPPED_TO)
      .sort((a, b) => a.missed - b.missed || b.completedDays.length - a.completedDays.length),
    restingCount: withMissed.filter(({ missed }) => missed > STOPPED_TO).length,
    perfectCount: pastDays
      ? members.filter((m) => m.completedDays.filter((day) => keys[day] < todayKey).length === pastDays).length
      : 0,
  };
};

// 달마다 읽는 날의 위치를 모은다
export const groupByMonth = (days: ReadingDay[]) => {
  const months = new Map<number, number[]>();
  days.forEach(({ date }, i) => {
    const month = Number(date.split("-")[1]);
    months.set(month, [...(months.get(month) ?? []), i]);
  });
  return [...months].map(([month, indexes]) => ({ month, indexes }));
};
