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

// 아무나 보낼 수 있는 주소라 길이를 막는다
const MAX_NAME = 50;
const MAX_TEXT = 50_000;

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
