import assert from "node:assert/strict";
import test from "node:test";
import { groupMarks } from "../lib/verseMarks.ts";

const mark = (id: string, ratio: number) => ({ id, label: id, ratio });
const ids = (marks: { id: string }[]) => marks.map(({ id }) => id);

test("담은 순서와 상관없이 위에서부터 놓는다", () => {
  assert.deepEqual(ids(groupMarks([mark("b", 0.8), mark("a", 0.2)], 0.05)), ["a", "b"]);
});

test("가까운 절은 첫 절 하나로 묶고, 길게 이어져도 간격마다 새로 표시한다", () => {
  const marks = [0, 0.03, 0.06, 0.09].map((ratio, i) => mark(String(i), ratio));
  assert.deepEqual(ids(groupMarks(marks, 0.05)), ["0", "2"]);
});

test("담은 절이 없으면 표시도 없다", () => {
  assert.deepEqual(groupMarks([], 0.05), []);
});
