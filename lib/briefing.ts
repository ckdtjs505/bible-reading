import { parseVerses, verseKey, type SharedVerse } from "./footprints.ts";

// 기록 완료 창의 "오늘 함온성 소식"에 쓰는 사실. 숫자는 모두 서버가 센 값이고, AI는 이걸로 문장만 쓴다.
// 이름과 기도 글은 담지 않는다
export type BriefingFacts = {
  day: number; // 몇 일차
  readerCount: number; // 이 분량을 지금까지 기록한 사람 수(밀린 분량을 읽어도 맞는 숫자)
  reading: string; // 오늘 분량 "요한계시록 19-22장"
  top: { ref: string; count: number } | null; // 가장 많이 담은 구절(3명 이상일 때만)
  mine: { ref: string; count: number }[]; // 내가 담은 구절 가운데 다른 사람도 담은 것
  myVerses: { ref: string; content: string }[]; // 내가 담은 구절과 본문(성경 글). AI가 한마디 권할 때 쓴다
  tomorrow: string | null; // 내일(한국 시간) 일정. 내일 일정이 없으면 null
};

type Reading = { book: string; start: string; end: string };

// 온라인으로 만나는 날. 읽는 분량이 없다
const HAMONSUNG_DAY = "함온성 데이";

// 분량 이름: "요한계시록 19-22장", 한 장이면 "룻기 1장". 함온성 데이는 장이 없다
export const formatReading = ({ book, start, end }: Reading) => {
  if (book === "함온성데이") return HAMONSUNG_DAY;
  return start === end ? `${book} ${start}장` : `${book} ${start}-${end}장`;
};

const refOf = ({ book, chapter, verse }: { book: string; chapter: number; verse: number }) =>
  `${book} ${chapter}:${verse}`;

// 여러 권을 읽는 날은 일정이 여러 줄이라 쉼표로 잇는다
const formatReadings = (ranges: Reading[]) => ranges.map(formatReading).join(", ");

export const buildBriefingFacts = (input: {
  plan: { daycount: string; ranges: Reading[] };
  next: Reading[] | null;
  readerCount: number;
  shared: SharedVerse[];
  myMessage: string;
}): BriefingFacts => {
  const { plan, next, readerCount, shared, myMessage } = input;
  const sharedByKey = new Map(shared.map((v) => [verseKey(v), v]));
  const top = shared.reduce<SharedVerse | null>((best, v) => (!best || v.count > best.count ? v : best), null);
  const mine = parseVerses(myMessage).flatMap((v) => {
    const hit = sharedByKey.get(verseKey(v));
    return hit ? [{ ref: refOf(v), count: hit.count }] : [];
  });
  // 프롬프트가 길어지지 않게 3절, 한 절 200자까지만
  const myVerses = parseVerses(myMessage)
    .slice(0, 3)
    .map((v) => ({ ref: refOf(v), content: v.content.slice(0, 200) }));
  return {
    day: Number(plan.daycount),
    readerCount,
    reading: formatReadings(plan.ranges),
    top: top && { ref: refOf(top), count: top.count },
    mine,
    myVerses,
    tomorrow: next && next.length ? formatReadings(next) : null,
  };
};

// AI에 주는 사실 목록. 말투와 규칙은 서버의 system 프롬프트에 있다
export const briefingPrompt = (f: BriefingFacts) =>
  [
    `오늘은 함온성 ${f.day}일차, 분량은 ${f.reading}입니다.`,
    `이 분량을 지금까지 함께 읽은 사람: ${f.readerCount}명`,
    f.top ? `이 분량을 읽은 사람들이 가장 많이 담은 구절: ${f.top.ref} (${f.top.count}명)` : "많이 담은 구절: 아직 없음",
    f.mine.length
      ? `이 분이 담은 구절 중 다른 사람도 담은 것: ${f.mine.map((m) => `${m.ref} (${m.count}명)`).join(", ")}`
      : "이 분이 담은 구절 중 다른 사람도 담은 것: 없음",
    f.myVerses.length
      ? `이 분이 오늘 담은 말씀:\n${f.myVerses.map((v) => `${v.ref} ${v.content}`).join("\n")}`
      : "이 분이 오늘 담은 말씀: 없음",
    !f.tomorrow
      ? "내일 일정: 없음(내일 이야기는 하지 않습니다)"
      : f.tomorrow === HAMONSUNG_DAY
        ? "내일: 함온성 데이(온라인으로 만나는 날, 읽는 분량 없음)"
        : `내일 분량: ${f.tomorrow}`,
  ].join("\n");

// 받침에 맞춰 을/를을 붙인다("19-22장을", "함온성 데이를")
const withEul = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code < 11172 && code % 28 !== 0 ? "을" : "를");
};

// AI를 못 쓸 때 같은 사실로 만드는 정해진 문장
export const fallbackBriefing = (f: BriefingFacts) =>
  [
    `${f.reading}은 지금까지 ${f.readerCount}명이 함께 읽었어요.`,
    f.top && `가장 많은 마음에 닿은 말씀은 ${f.top.ref}(${f.top.count}명)이에요.`,
    !f.tomorrow
      ? "함께 읽어 주셔서 고맙습니다."
      : f.tomorrow === HAMONSUNG_DAY
        ? "내일은 함온성 데이예요. 내일도 함께해요."
        : `내일은 ${withEul(f.tomorrow)} 읽어요. 내일도 함께해요.`,
  ]
    .filter(Boolean)
    .join(" ");

// 같은 사실(=같은 프롬프트)이면 AI를 다시 부르지 않게 잠깐 들고 있는다. 로그인 없는 주소라 같은 요청을 되풀이해도 비용이 늘지 않게.
// shortcut: 서버 인스턴스마다 따로 들고 있다. 인스턴스가 많아져 비용이 보이면 공용 저장소로
export const createBriefingCache = (ttlMs: number, now = () => Date.now(), maxSize = 500) => {
  const store = new Map<string, { text: string; at: number }>();
  return {
    get: (key: string) => {
      const hit = store.get(key);
      return hit && now() - hit.at <= ttlMs ? hit.text : undefined;
    },
    set: (key: string, text: string) => {
      if (store.size >= maxSize) store.clear();
      store.set(key, { text, at: now() });
    },
  };
};

// 브리핑을 점 목록으로 보이려고 문장마다 나눈다. "21:6"처럼 점 뒤에 띄어쓰기가 없는 곳은 자르지 않는다
export const splitSentences = (text: string) =>
  text
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
