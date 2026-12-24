import type { DailyPlan, ScheduleItem } from "@/type/biblePlan";
import { toComparableDate, toDateKey } from "./date.ts";

// 읽을 장을 화면에 보일 글자로 만든다: "1-3장". 장이 비어 있으면 빈칸
export const formatRange = (start: string | number, end: string | number) => {
  if (!Number(start) || !Number(end)) return "";
  return Number(start) === Number(end) ? `${start}장` : `${start}-${end}장`;
};

// 일정에 들어 있는 줄바꿈("\n" 글자 또는 진짜 줄바꿈)을 책 이름에서 지운다
export const cleanBook = (book: string) => book.replace(/\\n|\n/g, "");

// 책 이름과 장을 붙인다: "창세기 1-3장"
export const formatPassage = ({ book, start, end }: { book: string; start: string | number; end: string | number }) =>
  `${cleanBook(book)} ${formatRange(start, end)}`.trim();

// 줄이 바뀌어도 책 이름과 장은 떨어지지 않게 붙임 공백을 쓴다
export const formatPlan = (plan: DailyPlan) =>
  plan.verseRange.map((range) => formatPassage(range).replaceAll(" ", "\u00a0")).join(", ");

// 하루 분량 하나를 가리키는 이름표: 2026년 5번 분량 → "2026-5"(5월이 아니다)
// 번호가 해마다 1부터 다시 시작해 작년 5번과 올해 5번이 섞이지 않게 해를 붙인다
export const toReadKey = (date: string, index: string) => `${date.split("-")[0]}-${index}`;

// 일정 한 줄을 하루 분량에 더한다. 읽을 범위는 쌓고, 나머지 값은 이 줄 것으로 덮는다
const addItem = (plan: DailyPlan | undefined, item: ScheduleItem): DailyPlan => ({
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
export const planOnKey = (key: string, schedules: ScheduleItem[]): DailyPlan | null =>
  schedules.filter((item) => item.date === key && isReading(item)).reduce<DailyPlan | null>((plan, item) => addItem(plan ?? undefined, item), null);

// 날짜(Date)로 그날 분량을 찾는다. 없으면 null
export const planOnDate = (date: Date, schedules: ScheduleItem[]) => planOnKey(toDateKey(date), schedules);

// 날짜 순으로 정렬한 하루 분량 목록
const plansByDate = (schedules: ScheduleItem[]) => {
  const map = new Map<string, DailyPlan>();
  for (const item of schedules.filter(isReading)) map.set(item.date, addItem(map.get(item.date), item));
  return [...map.values()].sort((a, b) => toComparableDate(a.date) - toComparableDate(b.date));
};

// 그날 분량을 읽었는지(completed는 toReadKey 목록)
const isRead = (plan: DailyPlan, completed: Set<string>) => completed.has(toReadKey(plan.date, plan.index));

// 처음 읽은 본문의 날짜. 중간에 들어온 사람은 그 앞을 밀린 날로 세지 않는다
export const firstReadDate = (schedules: ScheduleItem[], completedKeys: string[]) => {
  const completed = new Set(completedKeys);
  return plansByDate(schedules).find((plan) => isRead(plan, completed))?.date ?? null;
};

// 첫 기록일부터 어제까지 본문이 있는데 안 읽은 날(날짜 순)과 오늘 분량
export const findCatchUp = (schedules: ScheduleItem[], completedKeys: string[], todayKey: string) => {
  const completed = new Set(completedKeys);
  const plans = plansByDate(schedules);
  const today = toComparableDate(todayKey);
  const todayPlan = plans.find((plan) => toComparableDate(plan.date) === today) ?? null;
  const first = plans.find((plan) => isRead(plan, completed));
  const missed = first
    ? plans.filter(
        (plan) => toComparableDate(plan.date) >= toComparableDate(first.date) && toComparableDate(plan.date) < today && !isRead(plan, completed),
      )
    : [];
  return { missed, todayPlan, todayRead: todayPlan ? isRead(todayPlan, completed) : false };
};

// 방금 읽은 날 다음의 밀린 날, 없으면 남은 것 중 가장 이른 날
export const nextMissed = (missed: DailyPlan[], currentDate: string) =>
  missed.find((plan) => toComparableDate(plan.date) > toComparableDate(currentDate)) ?? missed[0] ?? null;
