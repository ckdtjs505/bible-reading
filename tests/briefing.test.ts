import assert from "node:assert/strict";
import test from "node:test";
import { briefingPrompt, buildBriefingFacts, createBriefingCache, fallbackBriefing, formatReading, splitSentences } from "../lib/briefing.ts";

const plan = { daycount: "71", ranges: [{ book: "요한계시록", start: "19", end: "22" }] };
const shared = [
  { book: "요한계시록", chapter: 19, verse: 1, count: 32 },
  { book: "요한계시록", chapter: 21, verse: 4, count: 11 },
];
const facts = buildBriefingFacts({
  plan,
  next: [{ book: "창세기", start: "1", end: "3" }],
  readerCount: 172,
  shared,
  myMessage: "요한계시록\n21:4 모든 눈물을 그 눈에서 닦아 주시니",
});

test("가장 많이 담은 구절과 내가 담은 구절의 수를 고른다", () => {
  assert.deepEqual(facts, {
    day: 71,
    readerCount: 172,
    reading: "요한계시록 19-22장",
    top: { ref: "요한계시록 19:1", count: 32 },
    mine: [{ ref: "요한계시록 21:4", count: 11 }],
    myVerses: [{ ref: "요한계시록 21:4", content: "모든 눈물을 그 눈에서 닦아 주시니" }],
    tomorrow: "창세기 1-3장",
  });
});

test("mine이 비어도 사실 묶음이 만들어진다", () => {
  const f = buildBriefingFacts({ plan, next: null, readerCount: 5, shared: [], myMessage: "요한계시록\n20:1 또 내가 보매" });
  assert.deepEqual(f.mine, []);
  assert.equal(f.top, null);
});

test("다음 분량이 함온성 데이면 이름만", () => {
  const f = buildBriefingFacts({ plan, next: [{ book: "함온성데이", start: "", end: "" }], readerCount: 5, shared, myMessage: "" });
  assert.equal(f.tomorrow, "함온성 데이");
});

test("다음 분량이 없으면 null", () => {
  const f = buildBriefingFacts({ plan, next: null, readerCount: 5, shared, myMessage: "" });
  assert.equal(f.tomorrow, null);
});

test("한 장만 읽는 날은 범위 없이", () => {
  assert.equal(formatReading({ book: "룻기", start: "1", end: "1" }), "룻기 1장");
});

test("인원은 그 분량을 지금까지 함께 읽은 사람 수로 말한다", () => {
  assert.match(fallbackBriefing(facts), /요한계시록 19-22장은 지금까지 172명이 함께 읽었어요/);
  assert.doesNotMatch(fallbackBriefing(facts), /오늘 172명/);
});

test("내일 일정이 없으면 내일 이야기를 하지 않는다", () => {
  const text = fallbackBriefing({ ...facts, tomorrow: null });
  assert.doesNotMatch(text, /내일|끝까지/);
  assert.match(briefingPrompt({ ...facts, tomorrow: null }), /내일 일정: 없음/);
});

test("정해진 문장에는 받은 숫자만 들어간다", () => {
  const text = fallbackBriefing(facts);
  assert.match(text, /172명/);
  assert.match(text, /32명/);
  assert.match(text, /창세기 1-3장/);
});

test("정해진 문장은 없는 사실을 빼고 쓴다", () => {
  const text = fallbackBriefing({ ...facts, top: null, tomorrow: null });
  assert.doesNotMatch(text, /가장 많은/);
  assert.doesNotMatch(text, /내일은/);
});

test("프롬프트에 이름 칸이 없고 숫자가 들어간다", () => {
  const p = briefingPrompt(facts);
  assert.match(p, /172/);
  assert.match(p, /요한계시록 21:4/);
  assert.doesNotMatch(p, /이름/);
});

test("받침에 맞춰 을/를을 붙인다", () => {
  assert.match(fallbackBriefing({ ...facts, tomorrow: "레위기 1-3장" }), /레위기 1-3장을 읽어요/);
});

test("여러 권을 읽는 날은 쉼표로 잇는다", () => {
  const f = buildBriefingFacts({
    plan: { daycount: "3", ranges: [{ book: "룻기", start: "4", end: "4" }, { book: "사무엘상", start: "1", end: "2" }] },
    next: null, readerCount: 1, shared: [], myMessage: "",
  });
  assert.equal(f.reading, "룻기 4장, 사무엘상 1-2장");
});

test("내일이 함온성 데이면 읽는다고 하지 않는다", () => {
  const text = fallbackBriefing({ ...facts, tomorrow: "함온성 데이" });
  assert.match(text, /내일은 함온성 데이예요/);
  assert.doesNotMatch(text, /읽어요/);
  assert.match(briefingPrompt({ ...facts, tomorrow: "함온성 데이" }), /온라인으로 만나는 날/);
});

test("같은 사실이면 캐시에서 꺼내고, 시간이 지나면 버린다", () => {
  let now = 0;
  const cache = createBriefingCache(1000, () => now);
  cache.set("a", "글");
  assert.equal(cache.get("a"), "글");
  now = 1001;
  assert.equal(cache.get("a"), undefined);
});

test("브리핑을 문장마다 한 줄로 나눈다", () => {
  assert.deepEqual(
    splitSentences("오늘 2명이 함께 말씀을 기록했어요. 가장 많은 마음에 닿은 말씀은 요한계시록 21:6(84명)이에요.\n내일도 함께해요!"),
    ["오늘 2명이 함께 말씀을 기록했어요.", "가장 많은 마음에 닿은 말씀은 요한계시록 21:6(84명)이에요.", "내일도 함께해요!"],
  );
});

test("내가 담은 말씀 본문을 프롬프트에 넣어 한마디 권하게 한다", () => {
  const p = briefingPrompt(facts);
  assert.match(p, /요한계시록 21:4 모든 눈물을 그 눈에서 닦아 주시니/);
});

test("담은 말씀은 3절까지, 한 절은 200자까지만 보낸다", () => {
  const long = "가".repeat(300);
  const msg = "요한계시록\n" + [1, 2, 3, 4].map((v) => `20:${v} ${long}`).join("\n");
  const f = buildBriefingFacts({ plan, next: null, readerCount: 1, shared: [], myMessage: msg });
  assert.equal(f.myVerses.length, 3);
  assert.equal(f.myVerses[0].content.length, 200);
});
