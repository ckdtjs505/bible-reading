import assert from "node:assert/strict";
import test from "node:test";
import { findNameMismatches, formatAgo, orderGroupMates, parseRoster } from "../lib/groups.ts";

test("조 명단: 탭과 쉼표로 나누고 머리글과 빈 줄은 건너뛴다", () => {
  const { rows, errors } = parseRoster("이름\t조\n홍길동\t1조\n\n 김철수 , 2조 \r\n");
  assert.deepEqual(rows, [
    { name: "홍길동", group: "1조" },
    { name: "김철수", group: "2조" },
  ]);
  assert.deepEqual(errors, []);
});

test("조 명단: 직접 칠 때처럼 띄어쓰기로 나눠도 읽는다", () => {
  assert.deepEqual(parseRoster("오창선  1조\n박수진 1조").rows, [
    { name: "오창선", group: "1조" },
    { name: "박수진", group: "1조" },
  ]);
});

test("조 명단: 같은 이름은 뒤의 조를 쓰고, 칸이 빠진 줄은 알려 준다", () => {
  const { rows, errors } = parseRoster("홍길동\t1조\n이영희\n홍길동\t3조");
  assert.deepEqual(rows, [{ name: "홍길동", group: "3조" }]);
  assert.deepEqual(errors, ["2번째 줄: 이영희"]);
});

test("조원 순서: 오늘 기록한 사람이 최근 순으로 앞, 나머지는 가나다순", () => {
  const t = (s: string) => new Date(`2026-12-21T${s}:00+09:00`);
  assert.deepEqual(
    orderGroupMates(["홍길동", "김철수", "이영희", "박민수"], [
      { name: "이영희", recordedAt: t("09:00") },
      { name: "김철수", recordedAt: t("10:00") },
      { name: "이영희", recordedAt: t("08:00") },
    ]).map((m) => m.name),
    ["김철수", "이영희", "박민수", "홍길동"],
  );
});

test("조원 순서: 오늘 기록이 없으면 모두 recordedAt null, 가나다순", () => {
  assert.deepEqual(orderGroupMates(["홍길동", "김철수"], []), [
    { name: "김철수", recordedAt: null },
    { name: "홍길동", recordedAt: null },
  ]);
});

test("지난 시간 문구", () => {
  const now = Date.parse("2026-12-21T10:00:00+09:00");
  assert.equal(formatAgo(now - 30_000, now), "방금");
  assert.equal(formatAgo(now - 10 * 60_000, now), "10분 전");
  assert.equal(formatAgo(now - 3 * 3600_000, now), "3시간 전");
});

test("이름 확인: 기록한 적 없는 이름과 비슷한 기록 이름을 찾는다", () => {
  assert.deepEqual(
    findNameMismatches(["박수진", "오창선", "김 은혜", "이성훈"], ["박수진 집사", "오창선", "김은혜", "최민준"]),
    [
      { name: "박수진", similar: ["박수진 집사"] },
      { name: "김 은혜", similar: ["김은혜"] },
      { name: "이성훈", similar: [] },
    ],
  );
});
