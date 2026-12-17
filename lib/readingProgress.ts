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

const STOPPED_FROM = 3;
const STOPPED_TO = 12; // 월~토 두 주
const BRIEF_DAYS = 5;

// 새해 첫 읽는 날이 오기 전에는 지난해를 보여준다
export const seasonYear = (readings: { year: string; date: string }[], today: string) =>
  readings
    .filter(({ date }) => dateNum(date) <= dateNum(today))
    .reduce((latest, { year }) => (year > latest ? year : latest), "") || today.split("-")[0];

// 오늘은 아직 읽을 수 있으므로 놓친 날로 세지 않는다
export const buildOverview = (days: ReadingDay[], members: MemberProgress[], today: string) => {
  const todayKey = dateNum(today);
  const keys = days.map(({ date }) => dateNum(date));
  const counts = days.map(() => 0);
  members.forEach(({ completedDays }) => completedDays.forEach((day) => counts[day]++));

  // 일정이 다 끝났으면 뒤늦게 기록한 날이 아니라 어디까지 읽었는지로 나눈다
  const ended = keys.length > 0 && todayKey > keys[keys.length - 1];
  const pastDays = keys.filter((key) => key < todayKey).length;
  const withMissed = members.map((member) => {
    const last = ended ? (keys[member.completedDays.at(-1)!] ?? 0) : dateNum(member.lastActive);
    // 미리 읽어 둔 날은 놓친 날이 아니다
    const done = new Set(member.completedDays);
    return { ...member, missed: keys.filter((key, i) => key > last && key < todayKey && !done.has(i)).length };
  });
  const reading = withMissed.filter(({ missed }) => missed < STOPPED_FROM);
  const gone = withMissed.filter(({ missed }) => missed > STOPPED_TO);
  // 며칠만 읽은 이름에는 이름을 잘못 적은 것이 섞여 있어 오래 쉬는 사람과 나눈다
  const briefCount = gone.filter(({ completedDays }) => completedDays.length <= BRIEF_DAYS).length;
  const todayIndex = keys.indexOf(todayKey);

  return {
    ended,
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
    restingCount: gone.length - briefCount,
    briefCount,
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
