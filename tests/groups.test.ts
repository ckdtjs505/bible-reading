import assert from "node:assert/strict";
import test from "node:test";
import { parseRoster } from "../lib/groups.ts";

test("조 명단: 탭과 쉼표로 나누고 머리글과 빈 줄은 건너뛴다", () => {
  const { rows, errors } = parseRoster("이름\t조\n홍길동\t1조\n\n 김철수 , 2조 \r\n");
  assert.deepEqual(rows, [
    { name: "홍길동", group: "1조" },
    { name: "김철수", group: "2조" },
  ]);
  assert.deepEqual(errors, []);
});

test("조 명단: 같은 이름은 뒤의 조를 쓰고, 칸이 빠진 줄은 알려 준다", () => {
  const { rows, errors } = parseRoster("홍길동\t1조\n이영희\n홍길동\t3조");
  assert.deepEqual(rows, [{ name: "홍길동", group: "3조" }]);
  assert.deepEqual(errors, ["2번째 줄: 이영희"]);
});
