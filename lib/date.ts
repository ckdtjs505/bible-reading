const KST_OFFSET = 9 * 60 * 60 * 1000; // 한국 시간은 UTC보다 9시간 빠르다

// ── 한국 시간: 기기 시간대와 상관없이 한국 시간으로 구한다 ──

// 한국 시간(UTC+9) 기준 오늘
export const getKstToday = () => {
  const [year, month, day] = formatKstDate(new Date()).split(". ").map(Number);
  return { year, month, day };
};

// 한국 시간으로 그날 0시
export const getKstMidnight = (now: Date) => {
  const day = 24 * 60 * 60 * 1000;
  return new Date(Math.floor((now.getTime() + KST_OFFSET) / day) * day - KST_OFFSET);
};

// 한국 시간 기준 날짜 키: 2026-1-5
export const toKstDateKey = (now: Date) => formatKstDate(now).replaceAll(". ", "-");

// ── 날짜 키("2026-1-5")와 계산 ──

// 기기 시간 기준 날짜 키. 일정의 date와 같은 모양(0을 채우지 않음): 2026-1-5
export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

// "2026-1-5"와 "2026. 1. 5"를 앞뒤를 비교할 수 있는 같은 수(20260105)로 바꾼다
export const toComparableDate = (date: string) => {
  const [year, month, day] = date.match(/\d+/g)!.map(Number);
  return year * 10000 + month * 100 + day;
};

// 날짜에 며칠을 더한다(빼려면 음수). 시각은 버리고 그날 0시로 만든다
export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// ── 화면에 보일 글자 ──

// Date.getDay() 순서(일요일이 0)
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 화면에 보이는 날짜 모양: 2026. 1. 5
export const formatKstDate = (date: Date) => {
  // 9시간을 더한 뒤 UTC로 읽으면 기기 시간대와 상관없이 한국 날짜가 된다
  const kst = new Date(date.getTime() + KST_OFFSET);
  return `${kst.getUTCFullYear()}. ${kst.getUTCMonth() + 1}. ${kst.getUTCDate()}`;
};

// 14:05:09
export const formatKstTime = (date: Date) =>
  new Date(date.getTime() + KST_OFFSET).toISOString().slice(11, 19);

// "2026-12-2" → "12월 2일"
export const formatMonthDay = (date: string) => {
  const [, month, day] = date.split("-");
  return `${month}월 ${day}일`;
};

// 받은 기도 날짜 머리말: 12월 21일 (오늘) / 12월 20일 (어제) / 12월 1일 / 2025년 12월 31일
export const formatDayHeading = (date: Date, now: Date) => {
  const [y, m, d] = formatKstDate(date).split(". ");
  const day = formatKstDate(date);
  if (day === formatKstDate(now)) return `${m}월 ${d}일 (오늘)`;
  if (day === formatKstDate(new Date(now.getTime() - 24 * 60 * 60 * 1000))) return `${m}월 ${d}일 (어제)`;
  return y === formatKstDate(now).split(". ")[0] ? `${m}월 ${d}일` : `${y}년 ${m}월 ${d}일`;
};
