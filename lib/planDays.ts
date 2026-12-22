import type { Plan, ScheduleItem } from "@/type/biblePlan";
import { formatKstDate } from "./readingRecord.ts";

// 일정의 date와 같은 모양(0을 채우지 않음): 2026-1-5
export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

// Date.getDay() 순서(일요일이 0)
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 날짜에 며칠을 더한다(빼려면 음수). 시각은 버리고 그날 0시로 만든다
export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// 기기 시간대와 상관없이 한국 시간 기준 오늘
export const kstDateKey = (now: Date) => formatKstDate(now).replaceAll(". ", "-");

// "2026-1-5"와 "2026. 1. 5"를 앞뒤를 비교할 수 있는 같은 수(20260105)로 바꾼다
export const dateNum = (date: string) => {
  const [year, month, day] = date.match(/\d+/g)!.map(Number);
  return year * 10000 + month * 100 + day;
};

// "2026-12-2" → "12월 2일"
export const formatMonthDay = (date: string) => {
  const [, month, day] = date.split("-");
  return `${month}월 ${day}일`;
};

// 분량 번호는 해마다 1부터 다시 시작하므로 읽음 표시는 해와 함께 기억한다
export const readKey = (date: string, index: string) => `${date.split("-")[0]}-${index}`;

// 일정 한 줄을 하루 분량에 더한다. 읽을 범위는 쌓고, 나머지 값은 이 줄 것으로 덮는다
const addItem = (plan: Plan | undefined, item: ScheduleItem): Plan => ({
  index: item.index,
  daycount: item.daycount,
  date: item.date,
  lang: item.lang,
  verseRange: [
    ...(plan?.verseRange ?? []),
    { book: item.book, start: Number(item.start), end: Number(item.end) },
  ],
  img: item.img,
  videoId: item.videoId,
});

// 함온성데이처럼 장이 비어 있는 일정은 읽는 날이 아니다
const isReading = (item: ScheduleItem) => Number(item.start) > 0;

// 온라인으로 함께 만나는 날. 일정의 책 이름에 "함온성데이"라고 적는다
export const isHamonsungDay = (date: Date, schedules: ScheduleItem[]) =>
  schedules.some((item) => item.date === toDateKey(date) && /함온성\s*데이/.test(item.book));

// 여러 권을 읽는 날은 일정이 여러 줄이라 날짜마다 하나로 묶는다(번호 등은 마지막 줄 값)
export const planOnKey = (key: string, schedules: ScheduleItem[]): Plan | null =>
  schedules.filter((item) => item.date === key && isReading(item)).reduce<Plan | null>((plan, item) => addItem(plan ?? undefined, item), null);

// 날짜(Date)로 그날 분량을 찾는다. 없으면 null
export const transformToPlan = (date: Date, schedules: ScheduleItem[]) => planOnKey(toDateKey(date), schedules);

// 날짜 순으로 정렬한 하루 분량 목록
const plansByDate = (schedules: ScheduleItem[]) => {
  const map = new Map<string, Plan>();
  for (const item of schedules.filter(isReading)) map.set(item.date, addItem(map.get(item.date), item));
  return [...map.values()].sort((a, b) => dateNum(a.date) - dateNum(b.date));
};

// 그날 분량을 읽었는지(completed는 readKey 목록)
const isRead = (plan: Plan, completed: Set<string>) => completed.has(readKey(plan.date, plan.index));

// 처음 읽은 본문의 날짜. 중간에 들어온 사람은 그 앞을 밀린 날로 세지 않는다
export const firstReadDate = (schedules: ScheduleItem[], completedKeys: string[]) => {
  const completed = new Set(completedKeys);
  return plansByDate(schedules).find((plan) => isRead(plan, completed))?.date ?? null;
};

// 첫 기록일부터 어제까지 본문이 있는데 안 읽은 날(날짜 순)과 오늘 분량
export const findCatchUp = (schedules: ScheduleItem[], completedKeys: string[], todayKey: string) => {
  const completed = new Set(completedKeys);
  const plans = plansByDate(schedules);
  const today = dateNum(todayKey);
  const todayPlan = plans.find((plan) => dateNum(plan.date) === today) ?? null;
  const first = plans.find((plan) => isRead(plan, completed));
  const missed = first
    ? plans.filter(
        (plan) => dateNum(plan.date) >= dateNum(first.date) && dateNum(plan.date) < today && !isRead(plan, completed),
      )
    : [];
  return { missed, todayPlan, todayRead: todayPlan ? isRead(todayPlan, completed) : false };
};

// 방금 읽은 날 다음의 밀린 날, 없으면 남은 것 중 가장 이른 날
export const nextMissed = (missed: Plan[], currentDate: string) =>
  missed.find((plan) => dateNum(plan.date) > dateNum(currentDate)) ?? missed[0] ?? null;
