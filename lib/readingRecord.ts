export type RecordInput = {
  name: string;
  year: string;
  index: string;
  myMessage: string;
  pray: string;
  prayForUser: string;
};

export type MergedRecord = RecordInput & { daycount: string; recordedAt: Date };

// 예전 구글 시트의 한 행. 빈 칸은 키가 아예 없다
export type SheetRow = {
  index: string;
  Timestamp: string;
  name: string;
  daycnt: string;
  myMessage?: string;
  pray?: string;
  prayForUser?: string;
};

const KST_OFFSET = 9 * 60 * 60 * 1000;
const MAX_NAME = 50;
const MAX_TEXT = 50_000;

// 시트에서 쓰던 날짜 모양: 2026. 1. 5
export const formatKstDate = (date: Date) => {
  const kst = new Date(date.getTime() + KST_OFFSET);
  return `${kst.getUTCFullYear()}. ${kst.getUTCMonth() + 1}. ${kst.getUTCDate()}`;
};

// 잘못된 입력이면 null
export const parseRecordInput = (body: unknown): RecordInput | null => {
  if (!body || typeof body !== "object") return null;
  const { name, year, index, myMessage = "", pray = "", prayForUser = "" } =
    body as Record<string, unknown>;

  if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME) return null;
  if (typeof year !== "string" || !/^\d{4}$/.test(year)) return null;
  if (typeof index !== "string" || !/^\d{1,4}$/.test(index)) return null;
  if (typeof myMessage !== "string" || myMessage.length > MAX_TEXT) return null;
  if (typeof pray !== "string" || pray.length > MAX_TEXT) return null;
  if (typeof prayForUser !== "string" || prayForUser.length > MAX_TEXT) return null;

  return { name: name.trim(), year, index, myMessage, pray, prayForUser };
};

const joinText = (a: string, b: string) =>
  a === b || !b ? a : a ? `${a}\n\n${b}` : b;

// 시트 행을 (이름, 연도, 번호)마다 하나로 합친다. daycounts의 키는 "2026-5"
export const mergeSheetRows = (rows: SheetRow[], daycounts: Map<string, string>): MergedRecord[] => {
  const merged = new Map<string, MergedRecord>();

  for (const row of rows) {
    const date = row.Timestamp.match(/^(\d{4})\. (\d{1,2})\. (\d{1,2})/);
    if (!date) throw new Error(`날짜를 읽을 수 없는 행: ${row.Timestamp}`);
    const [, year, month, day] = date;
    const input = parseRecordInput({ ...row, year });
    const daycount = daycounts.get(`${year}-${row.index}`);
    if (!input || !daycount) throw new Error(`옮길 수 없는 행: ${year}년 ${row.index}번`);

    const recordedAt = new Date(Date.UTC(+year, +month - 1, +day) - KST_OFFSET);
    const key = JSON.stringify([input.name, year, input.index]);
    const prev = merged.get(key);
    merged.set(key, prev
      ? {
          ...prev,
          myMessage: joinText(prev.myMessage, input.myMessage),
          pray: joinText(prev.pray, input.pray),
          prayForUser: joinText(prev.prayForUser, input.prayForUser),
          recordedAt: recordedAt > prev.recordedAt ? recordedAt : prev.recordedAt,
        }
      : { ...input, daycount, recordedAt });
  }

  return [...merged.values()];
};
