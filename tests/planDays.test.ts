import assert from "node:assert/strict";
import test from "node:test";
import { findCatchUp, firstReadDate, isHamonsungDay, kstDateKey, nextMissed, planOnKey } from "../lib/planDays.ts";

const row = (index: string, date: string, book = "창세기") => ({
  index, daycount: index, date, lang: "", book, start: "1", end: "2", img: "", videoId: "",
});
// 12월 1~5일 매일 본문, 6일(일요일)은 쉬고, 7일은 두 권을 읽는다
const schedules = [
  row("1", "2026-12-1"), row("2", "2026-12-2"), row("3", "2026-12-3"),
  row("4", "2026-12-4"), row("5", "2026-12-5"),
  row("6", "2026-12-7"), row("7", "2026-12-7", "출애굽기"),
  row("8", "2026-12-8"),
];
const keys = (...indexes: string[]) => indexes.map((i) => `2026-${i}`);
const dates = (r: ReturnType<typeof findCatchUp>) => r.missed.map((p) => p.date);

test("1. 처음 온 사람(기록 없음)은 밀린 날이 없다", () => {
  assert.deepEqual(dates(findCatchUp(schedules, [], "2026-12-8")), []);
});

test("2. 어제까지 다 읽었으면 밀린 날이 없다. 쉬는 날은 세지 않는다", () => {
  assert.deepEqual(dates(findCatchUp(schedules, keys("1", "2", "3", "4", "5", "7"), "2026-12-8")), []);
});

test("3. 중간에 하루 빠지면 그날부터 이어 읽는다", () => {
  const r = findCatchUp(schedules, keys("1", "2", "4", "5", "7"), "2026-12-8");
  assert.deepEqual(dates(r), ["2026-12-3"]);
  assert.equal(r.missed[0].daycount, "3");
});

test("4. 일정 중간에 시작한 사람은 첫 기록일 이전으로 가지 않는다", () => {
  const completed = keys("3", "5");
  assert.deepEqual(dates(findCatchUp(schedules, completed, "2026-12-8")), ["2026-12-4", "2026-12-7"]);
  assert.equal(firstReadDate(schedules, completed), "2026-12-3");
  assert.equal(firstReadDate(schedules, []), null);
});

test("5. 오늘은 읽었지만 이전에 빠진 날이 있다", () => {
  const r = findCatchUp(schedules, keys("1", "3", "4", "5", "7", "8"), "2026-12-8");
  assert.equal(r.todayRead, true);
  assert.deepEqual(dates(r), ["2026-12-2"]);
});

test("6. 오늘 본문이 없거나 일정이 끝났어도 밀린 날은 찾는다", () => {
  const sunday = findCatchUp(schedules, keys("1", "3"), "2026-12-6");
  assert.equal(sunday.todayPlan, null);
  assert.deepEqual(dates(sunday), ["2026-12-2", "2026-12-4", "2026-12-5"]);

  const ended = findCatchUp(schedules, keys("1", "2", "3", "4", "5", "7"), "2026-12-31");
  assert.equal(ended.todayPlan, null);
  assert.deepEqual(dates(ended), ["2026-12-8"]);
});

test("두 권 읽는 날은 하루로 묶고, 마지막 줄 번호로 읽음을 판단한다", () => {
  const plan = planOnKey("2026-12-7", schedules);
  assert.equal(plan?.index, "7");
  assert.equal(plan?.verseRange.length, 2);
  // 6번만 기록된 경우는 읽지 않은 날
  assert.deepEqual(dates(findCatchUp(schedules, keys("1", "2", "3", "4", "5", "6"), "2026-12-8")), ["2026-12-7"]);
});

test("다음 말씀: 방금 읽은 날 뒤의 밀린 날, 없으면 남은 가장 이른 날", () => {
  const { missed } = findCatchUp(schedules, keys("1", "3"), "2026-12-8");
  assert.equal(nextMissed(missed, "2026-12-3")?.date, "2026-12-4");
  assert.equal(nextMissed(missed, "2026-12-7")?.date, "2026-12-2");
  assert.equal(nextMissed([], "2026-12-3"), null);
});

test("함온성 데이는 읽는 날도 밀린 날도 아니다", () => {
  const withMeeting = [...schedules, { ...row("9", "2026-12-9", "함온성데이"), start: "", end: "" }, row("10", "2026-12-10")];
  assert.equal(planOnKey("2026-12-9", withMeeting), null);
  assert.deepEqual(dates(findCatchUp(withMeeting, keys("8"), "2026-12-10")), []);
  assert.equal(isHamonsungDay(new Date(2026, 11, 9), withMeeting), true);
  assert.equal(isHamonsungDay(new Date(2026, 11, 8), withMeeting), false);
});

test("오늘: 한국 시간 자정에 바뀐다", () => {
  assert.equal(kstDateKey(new Date("2026-12-07T14:59:59Z")), "2026-12-7");
  assert.equal(kstDateKey(new Date("2026-12-07T15:00:00Z")), "2026-12-8");
});
