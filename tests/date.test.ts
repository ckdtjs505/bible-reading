import assert from "node:assert/strict";
import test from "node:test";
import { formatDayHeading, formatKstDate, formatKstTime, getKstMidnight, toKstDateKey } from "../lib/date.ts";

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

test("날짜 머리말: 오늘, 어제, 다른 날, 다른 해", () => {
  const now = new Date("2026-12-21T00:30:00+09:00");
  assert.equal(formatDayHeading(new Date("2026-12-21T00:10:00+09:00"), now), "12월 21일 (오늘)");
  assert.equal(formatDayHeading(new Date("2026-12-20T23:59:00+09:00"), now), "12월 20일 (어제)");
  assert.equal(formatDayHeading(new Date("2026-12-01T12:00:00+09:00"), now), "12월 1일");
  assert.equal(formatDayHeading(new Date("2025-12-31T12:00:00+09:00"), now), "2025년 12월 31일");
});

test("오늘: 한국 시간 자정에 바뀐다", () => {
  assert.equal(toKstDateKey(new Date("2026-12-07T14:59:59Z")), "2026-12-7");
  assert.equal(toKstDateKey(new Date("2026-12-07T15:00:00Z")), "2026-12-8");
});
