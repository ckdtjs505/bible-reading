// 기록 폼이 /api/records로 보내는 값
export type RecordInput = {
  name: string;
  year: string; // 분량의 해
  index: string; // 그해 분량 번호
  myMessage: string; // 내 말씀(담은 구절 글)
  pray: string; // 한줄기도
  prayForUser: string; // 앞사람을 위한 기도
  // 앞사람을 위한 기도를 받는 사람 이름. 그 사람 화면에 알림으로 뜬다
  prayForName: string;
};

// DB에 들어간 기록: 서버가 일차와 기록 시각을 붙인다
export type StoredRecord = RecordInput & { daycount: string; recordedAt: Date };

const KST_OFFSET = 9 * 60 * 60 * 1000; // 한국 시간은 UTC보다 9시간 빠르다
// 아무나 보낼 수 있는 주소라 길이를 막는다
const MAX_NAME = 50;
const MAX_TEXT = 50_000;

// 화면에 보이는 날짜 모양: 2026. 1. 5
export const formatKstDate = (date: Date) => {
  // 9시간을 더한 뒤 UTC로 읽으면 기기 시간대와 상관없이 한국 날짜가 된다
  const kst = new Date(date.getTime() + KST_OFFSET);
  return `${kst.getUTCFullYear()}. ${kst.getUTCMonth() + 1}. ${kst.getUTCDate()}`;
};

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

// 14:05:09
export const formatKstTime = (date: Date) =>
  new Date(date.getTime() + KST_OFFSET).toISOString().slice(11, 19);

// 잘못된 입력이면 null
export const parseRecordInput = (body: unknown): RecordInput | null => {
  if (!body || typeof body !== "object") return null;
  const { name, year, index, myMessage = "", pray = "", prayForUser = "", prayForName = "" } =
    body as Record<string, unknown>;

  // 칸마다 모양과 길이를 확인한다. 하나라도 어긋나면 저장하지 않는다
  if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME) return null;
  if (typeof year !== "string" || !/^\d{4}$/.test(year)) return null;
  if (typeof index !== "string" || !/^\d{1,4}$/.test(index)) return null;
  if (typeof myMessage !== "string" || myMessage.length > MAX_TEXT) return null;
  if (typeof pray !== "string" || pray.length > MAX_TEXT) return null;
  if (typeof prayForUser !== "string" || prayForUser.length > MAX_TEXT) return null;
  if (typeof prayForName !== "string" || prayForName.trim().length > MAX_NAME) return null;

  return { name: name.trim(), year, index, myMessage, pray, prayForUser, prayForName: prayForName.trim() };
};

// 이름 자동완성: 입력한 글자로 시작하는 이름. 정규식 글자는 글자 그대로 찾는다
export const namePrefixPattern = (prefix: string) =>
  new RegExp(`^${prefix.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);

// 받은 기도 날짜 머리말: 12월 21일 (오늘) / 12월 20일 (어제) / 12월 1일 / 2025년 12월 31일
export const formatDayHeading = (date: Date, now: Date) => {
  const [y, m, d] = formatKstDate(date).split(". ");
  const day = formatKstDate(date);
  if (day === formatKstDate(now)) return `${m}월 ${d}일 (오늘)`;
  if (day === formatKstDate(new Date(now.getTime() - 24 * 60 * 60 * 1000))) return `${m}월 ${d}일 (어제)`;
  return y === formatKstDate(now).split(". ")[0] ? `${m}월 ${d}일` : `${y}년 ${m}월 ${d}일`;
};
