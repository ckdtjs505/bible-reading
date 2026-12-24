import assert from "node:assert/strict";
import test from "node:test";
import { namePrefixPattern, parseRecordInput } from "../lib/server/recordInput.ts";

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

test("이름 자동완성: 앞글자로 찾고 정규식 글자는 그대로 찾는다", () => {
  assert.ok(namePrefixPattern(" 김 ").test("김철수"));
  assert.ok(!namePrefixPattern("철").test("김철수"));
  assert.ok(!namePrefixPattern(".*").test("김철수"));
  assert.ok(namePrefixPattern("(a").test("(a)"));
});
