import { bookKeyNumber } from "../constants/bibleNumber.ts";

type VerseRef = { book: string; chapter: number; verse: number };
type SavedVerse = VerseRef & { content: string };
// /api/mywords가 주는 기록. year·index는 일정 분량, Timestamp는 담은 날(한국 시간 "2026. 3. 5")
type WordRecord = { year: string; index: string; Timestamp: string; myMessage: string };
// label: 이 절 아래에 "…나도 여기 머물렀어요" 문구를 다는지
type Footprint = { year: number; month: number; label: boolean };

// 절 하나를 가리키는 이름표: "창세기-1-3". 화면 요소 id와 비교용 키로 쓴다
export const verseKey = ({ book, chapter, verse }: VerseRef) => `${book}-${chapter}-${verse}`;

// "시편\n23:4 본문…" 블록을 빈 줄로 이은 글에서 구절을 읽는다. 모르는 책이나 줄은 건너뛴다
export const parseVerses = (myMessage: string): SavedVerse[] =>
  myMessage.split("\n\n").flatMap((block) => {
    const [book, ...lines] = block.trim().split("\n");
    if (!bookKeyNumber(book)) return [];
    return lines.flatMap((line) => {
      const match = /^(\d+):(\d+) (.*)$/.exec(line);
      return match ? [{ book, chapter: Number(match[1]), verse: Number(match[2]), content: match[3] }] : [];
    });
  });

// 그날 분량(year, index)에 저장해 둔 내 구절. 없으면 빈 목록
export const dayRecordVerses = (records: WordRecord[], year: string, index: string): SavedVerse[] => {
  const record = records.find((r) => r.year === year && r.index === index);
  return record ? parseVerses(record.myMessage) : [];
};

// "2026. 3. 5"를 날짜 비교용 수로. 못 읽으면 NaN
const parseTimestamp = (timestamp: string) => {
  const [year, month, day] = timestamp.split(".").map((part) => Number(part.trim()));
  return { year, month, time: Date.UTC(year, month - 1, day) };
};

/**
 * 화면에 보이는 절(shown, 표시 순서) 가운데 지난해 일정에서 담았던 절을 찾는다.
 * label: 같은 기록에서 담아 화면에서 붙어 있는 절 묶음의 마지막 절에만 문구를 단다.
 * planYear는 지금 연 분량의 해. 같은 해 기록은 하이라이트가 맡으므로 발자국이 아니다.
 */
export const findFootprints = (
  records: WordRecord[],
  shown: VerseRef[],
  planYear: string,
): Map<string, Footprint> => {
  // 절마다 가장 최근의 지난해 기록
  const latest = new Map<string, { recordIndex: number; time: number; year: number; month: number }>();
  records.forEach(({ year: recordYear, Timestamp, myMessage }, recordIndex) => {
    const { year, month, time } = parseTimestamp(Timestamp);
    if (Number.isNaN(time) || !(Number(recordYear) < Number(planYear))) return;
    for (const ref of parseVerses(myMessage)) {
      const key = verseKey(ref);
      const prev = latest.get(key);
      if (!prev || time > prev.time) latest.set(key, { recordIndex, time, year, month });
    }
  });

  // 화면에서 바로 다음 절이 같은 기록이면 문구는 그 절에 미룬다. 떨어진 절은 저마다 문구를 단다
  const shownKeys = shown.map(verseKey);
  const found = new Map<string, Footprint>();
  shownKeys.forEach((key, i) => {
    const hit = latest.get(key);
    if (!hit) return;
    const next = latest.get(shownKeys[i + 1]);
    found.set(key, { year: hit.year, month: hit.month, label: next?.recordIndex !== hit.recordIndex });
  });
  return found;
};

// 이만큼 이상이 담은 절만 사람 수를 보여 준다. 한두 사람이면 누가 담았는지 짐작될 수 있다
const SHARED_MIN_PEOPLE = 3;

export type SharedVerse = VerseRef & { count: number };

// 한 분량의 기록들(한 사람에 하나)에서 절마다 담은 사람 수
export const countSharedVerses = (myMessages: string[], minPeople = SHARED_MIN_PEOPLE): SharedVerse[] => {
  const counts = new Map<string, SharedVerse>();
  for (const message of myMessages) {
    // 한 사람이 같은 절을 두 번 적어도 한 번만 센다
    const refs = new Map(parseVerses(message).map((ref) => [verseKey(ref), ref]));
    for (const [key, { book, chapter, verse }] of refs) {
      const entry = counts.get(key) ?? { book, chapter, verse, count: 0 };
      entry.count++;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].filter(({ count }) => count >= minPeople);
};
