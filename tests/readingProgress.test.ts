import assert from "node:assert/strict";
import test from "node:test";
import { buildProgress } from "../lib/readingProgress.ts";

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
