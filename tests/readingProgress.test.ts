import assert from "node:assert/strict";
import test from "node:test";
import { buildOverview, buildProgress, groupByMonth, seasonYear } from "../lib/readingProgress.ts";

test("진행: 다시 시작한 1일차는 따로, 여러 권 읽는 날은 하루로 센다", () => {
  const schedules = [
    { index: "10", date: "2026-9-7", daycount: "1" },
    { index: "1", date: "2026-1-5", daycount: "1" },
    { index: "2", date: "2026-1-6", daycount: "2" },
    { index: "3", date: "2026-1-6", daycount: "2" },
  ];
  const at = (d: string) => new Date(d);
  const { days, members } = buildProgress(schedules, [
    { name: "나", index: "10", recordedAt: at("2026-09-07") },
    { name: "가", index: "3", recordedAt: at("2026-01-08") },
    { name: "가", index: "2", recordedAt: at("2026-01-06") },
    { name: "가", index: "1", recordedAt: at("2026-01-05") },
  ], (d) => d.toISOString().slice(0, 10));

  assert.deepEqual(days.map((d) => d.date), ["2026-1-5", "2026-1-6", "2026-9-7"]);
  assert.deepEqual(members, [
    { name: "가", completedDays: [0, 1], lastActive: "2026-01-08" },
    { name: "나", completedDays: [2], lastActive: "2026-09-07" },
  ]);
});

test("대시보드: 오늘은 놓친 날로 세지 않고, 최근 멈춘 사람과 오래 쉬는 사람을 나눈다", () => {
  const days = Array.from({ length: 15 }, (_, i) => ({ date: `2026-1-${i + 1}`, daycount: String(i + 1) }));
  const member = (name: string, read: number) => ({
    name,
    completedDays: Array.from({ length: read }, (_, i) => i),
    lastActive: `2026. 1. ${read}`,
  });
  // 14일이 오늘: 놓친 날 = 13 - 마지막으로 읽은 날
  const members = [member("오늘", 14), member("어제", 13), member("이틀", 11), member("사흘", 10), member("두주", 1)];
  const overview = buildOverview(days, members, "2026-1-14");

  assert.equal(overview.todayCount, 1);
  assert.deepEqual(overview.waiting, ["어제", "이틀"]);
  assert.equal(overview.readingCount, 3);
  assert.deepEqual(overview.stopped.map(({ name, missed }) => [name, missed]), [["사흘", 3], ["두주", 12]]);
  assert.equal(overview.perfectCount, 2);
  assert.equal(overview.recentDays.length, 12);
  assert.deepEqual(overview.recentDays[0], { date: "2026-1-14", daycount: "14", count: 1 });

  const ahead = { ...member("미리", 13), lastActive: "2026. 1. 5" };
  assert.deepEqual(buildOverview(days, [ahead], "2026-1-14").stopped, []);

  const later = buildOverview(days, members, "2026-2-1");
  assert.equal(later.todayCount, null);
  assert.equal(overview.ended, false);
  assert.equal(later.ended, true);
  // 며칠만 읽고 멈춘 이름은 오래 쉬는 사람과 나눈다
  assert.deepEqual([later.restingCount, later.briefCount], [0, 1]);
});

test("대시보드: 다 끝난 뒤에는 밀린 날을 뒤늦게 기록해도 끝까지 읽은 사람으로 세지 않는다", () => {
  const days = Array.from({ length: 20 }, (_, i) => ({ date: `2026-11-${i + 1}`, daycount: String(i + 1) }));
  const late = { name: "늦게", completedDays: [0, 1, 2, 3, 4, 5], lastActive: "2026. 12. 15" };
  const overview = buildOverview(days, [late], "2026-12-17");
  assert.deepEqual([overview.readingCount, overview.restingCount], [0, 1]);
});

test("대시보드: 새해 첫 읽는 날 전까지는 지난해를 보여준다", () => {
  const readings = [{ year: "2027", date: "2027-1-4" }, { year: "2026", date: "2026-1-5" }];
  assert.equal(seasonYear(readings, "2026-12-17"), "2026");
  assert.equal(seasonYear(readings, "2027-1-3"), "2026");
  assert.equal(seasonYear(readings, "2027-1-4"), "2027");
  assert.equal(seasonYear([], "2027-1-4"), "2027");
});

test("진행 현황: 읽는 날을 달별로 묶는다", () => {
  const days = ["2026-1-30", "2026-1-31", "2026-2-2"].map((date) => ({ date, daycount: "1" }));
  assert.deepEqual(groupByMonth(days), [{ month: 1, indexes: [0, 1] }, { month: 2, indexes: [2] }]);
});
