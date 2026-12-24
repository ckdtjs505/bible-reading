import assert from "node:assert/strict";
import test from "node:test";
import { getTodayMessage } from "../components/TodayCount/todayMessage.ts";

const message = (situation: Partial<Parameters<typeof getTodayMessage>[0]>) =>
  getTodayMessage({ count: 170, hasPlan: true, isRead: false, hour: 9, ...situation });

test("내가 읽었는지와 시간에 따라 한마디가 바뀐다", () => {
  assert.equal(message({}).title, "오늘 170명이 함온성을 진행했어요");
  assert.equal(message({ hour: 20 }).comment, "천천히 읽고 171번째로 함께해 주세요");
  assert.equal(message({ hour: 21 }).comment, "늦지 않았어요. 편히 읽고 주무세요");
  assert.equal(message({ count: 0, hour: 23 }).comment, "오늘의 첫 말씀을 열어 주세요");
  assert.equal(message({ isRead: true, hour: 22 }).comment, "오늘도 함께해 주셔서 고맙습니다");
});

test("본문 없는 날에는 오늘 분량을 읽은 것처럼 말하지 않는다", () => {
  assert.equal(message({ hasPlan: false, count: 1 }).title, "본문 없는 날에도 1명이 읽었어요");
  assert.equal(message({ hasPlan: false, count: 0 }).title, "오늘은 정해진 본문이 없는 날이에요");
});
