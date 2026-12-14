import assert from "node:assert/strict";
import test from "node:test";
import { formatKstDate, mergeSheetRows, parseRecordInput } from "../lib/readingRecord.ts";

const input = { name: " 홍길동 ", year: "2026", index: "5", myMessage: "말씀" };

test("입력: 이름 공백을 떼고 빠진 글은 빈 문자열로 둔다", () => {
  assert.deepEqual(parseRecordInput(input), {
    name: "홍길동", year: "2026", index: "5", myMessage: "말씀", pray: "", prayForUser: "",
  });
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
  ]) assert.equal(parseRecordInput(bad), null);
});

const row = (over = {}) => ({
  index: "5", Timestamp: "2026. 1. 9", name: "홍길동", daycnt: "5", myMessage: "가", ...over,
});
const daycounts = new Map([["2026-5", "5"], ["2026-6", "6"]]);

test("합치기: 공백만 다른 이름은 한 사람, 다른 글은 이어 붙이고 늦은 날짜를 남긴다", () => {
  assert.deepEqual(
    mergeSheetRows([row(), row({ name: "홍길동 ", myMessage: "나", pray: "기도", Timestamp: "2026. 1. 10" })], daycounts),
    [{
      name: "홍길동", year: "2026", index: "5", daycount: "5",
      myMessage: "가\n\n나", pray: "기도", prayForUser: "",
      recordedAt: new Date("2026-01-09T15:00:00Z"),
    }],
  );
});

test("합치기: 같은 글은 한 번만, 번호가 다르면 따로, 일차는 일정을 따른다", () => {
  const merged = mergeSheetRows([row(), row(), row({ index: "6", daycnt: "99" })], daycounts);
  assert.deepEqual(merged.map((r) => [r.index, r.daycount, r.myMessage]), [["5", "5", "가"], ["6", "6", "가"]]);
});

test("합치기: 일정에 없는 번호나 읽을 수 없는 날짜는 조용히 버리지 않고 멈춘다", () => {
  assert.throws(() => mergeSheetRows([row({ index: "7" })], daycounts));
  assert.throws(() => mergeSheetRows([row({ Timestamp: "어제" })], daycounts));
});

test("날짜: 한국 시간 자정을 기준으로 바뀐다", () => {
  assert.equal(formatKstDate(new Date("2026-01-04T14:59:59Z")), "2026. 1. 4");
  assert.equal(formatKstDate(new Date("2026-01-04T15:00:00Z")), "2026. 1. 5");
});
