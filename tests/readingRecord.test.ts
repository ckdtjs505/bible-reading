import assert from "node:assert/strict";
import test from "node:test";
import { formatKstDate, formatKstTime, getKstMidnight, parseRecordInput } from "../lib/readingRecord.ts";

const input = { name: " 홍길동 ", year: "2026", index: "5", myMessage: "말씀" };

test("입력: 이름 공백을 떼고 빠진 글은 빈 문자열로 둔다", () => {
  assert.deepEqual(parseRecordInput(input), {
    name: "홍길동", year: "2026", index: "5", myMessage: "말씀", pray: "", prayForUser: "", prayForName: "",
  });
  assert.equal(parseRecordInput({ ...input, prayForName: " 김철수 " })?.prayForName, "김철수");
});

test("입력: 빈 이름, 문자열이 아닌 값, 지나치게 긴 글은 거절한다", () => {
  for (const bad of [
    null, "글", {},
    { ...input, name: "  " },
    { ...input, name: { $ne: "" } },
    { ...input, name: "가".repeat(51) },
    { ...input, year: "26" },
    { ...input, index: 5 },
    { ...input, index: "" },
    { ...input, pray: { $gt: "" } },
    { ...input, myMessage: "가".repeat(50_001) },
    { ...input, prayForName: "가".repeat(51) },
    { ...input, prayForName: { $ne: "" } },
  ]) assert.equal(parseRecordInput(bad), null);
});

test("날짜: 한국 시간 자정을 기준으로 바뀐다", () => {
  assert.equal(formatKstDate(new Date("2026-01-04T14:59:59Z")), "2026. 1. 4");
  assert.equal(formatKstDate(new Date("2026-01-04T15:00:00Z")), "2026. 1. 5");
});

test("시각: 한국 시간으로 보여준다", () => {
  assert.equal(formatKstTime(new Date("2026-01-04T15:00:00Z")), "00:00:00");
  assert.equal(formatKstTime(new Date("2026-01-05T05:05:09Z")), "14:05:09");
});

test("오늘은 한국 시간 0시에 시작한다", () => {
  const midnight = "2026-12-16T15:00:00.000Z";
  assert.equal(getKstMidnight(new Date("2026-12-17T00:00:00+09:00")).toISOString(), midnight);
  // 세계 표준시로 날짜가 바뀌기 전과 후 모두 같은 날이다
  assert.equal(getKstMidnight(new Date("2026-12-17T08:59:59+09:00")).toISOString(), midnight);
  assert.equal(getKstMidnight(new Date("2026-12-17T23:59:59+09:00")).toISOString(), midnight);
});

test("이름 자동완성: 앞글자로 찾고 정규식 글자는 그대로 찾는다", async () => {
  const { namePrefixPattern } = await import("../lib/readingRecord.ts");
  assert.ok(namePrefixPattern(" 김 ").test("김철수"));
  assert.ok(!namePrefixPattern("철").test("김철수"));
  assert.ok(!namePrefixPattern(".*").test("김철수"));
  assert.ok(namePrefixPattern("(a").test("(a)"));
});

test("날짜 머리말: 오늘, 어제, 다른 날, 다른 해", async () => {
  const { formatDayHeading } = await import("../lib/readingRecord.ts");
  const now = new Date("2026-12-21T00:30:00+09:00");
  assert.equal(formatDayHeading(new Date("2026-12-21T00:10:00+09:00"), now), "12월 21일 (오늘)");
  assert.equal(formatDayHeading(new Date("2026-12-20T23:59:00+09:00"), now), "12월 20일 (어제)");
  assert.equal(formatDayHeading(new Date("2026-12-01T12:00:00+09:00"), now), "12월 1일");
  assert.equal(formatDayHeading(new Date("2025-12-31T12:00:00+09:00"), now), "2025년 12월 31일");
});
