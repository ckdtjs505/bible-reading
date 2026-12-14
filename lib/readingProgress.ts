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
