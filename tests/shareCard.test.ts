import assert from "node:assert/strict";
import test from "node:test";
import { planShareCard, shareCard } from "../lib/shareCard.ts";

const plan = (verseRange: { book: string; start: number; end: number }[], daycount = "69") => ({
  index: "1", daycount, date: "2026-12-7", lang: "", verseRange, img: "", videoId: "",
});

test("날짜와 읽을 말씀, 일차를 적는다", () => {
  const card = planShareCard(plan([{ book: "요한계시록", start: 10, end: 12 }]));
  assert.equal(card.title, "12월 7일 말씀 · 요한계시록 10-12장");
  assert.equal(card.description, "함온성 69일차 · 함께하는 온라인 성경통독");
  assert.deepEqual(card.images, shareCard.images);
});

test("여러 권을 읽는 날은 모두 적고, 줄바꿈 글자는 뺀다", () => {
  const card = planShareCard(plan([{ book: "요한\\n이서", start: 1, end: 1 }, { book: "유다서", start: 1, end: 1 }], ""));
  assert.equal(card.title, "12월 7일 말씀 · 요한이서 1장, 유다서 1장");
  assert.equal(card.description, "함온성 함께하는 온라인 성경통독");
});

test("읽을 말씀이 없는 날은 기본 카드", () => {
  assert.deepEqual(planShareCard(null), shareCard);
});
