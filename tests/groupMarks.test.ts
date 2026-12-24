import assert from "node:assert/strict";
import test from "node:test";
import { groupMarks } from "../components/VerseMarks/groupMarks.ts";

const mark = (id: string, ratio: number) => ({ id, label: id, ratio });
const ids = (marks: { id: string }[]) => marks.map(({ id }) => id);

test("담은 순서와 상관없이 위에서부터 놓는다", () => {
  assert.deepEqual(ids(groupMarks([mark("b", 0.8), mark("a", 0.2)], 0.05)), ["a", "b"]);
});

test("이어지는 절은 첫 절에서 마지막 절까지 한 표시로 잇는다", () => {
  const marks = [0, 0.03, 0.06, 0.09, 0.5].map((ratio, i) => mark(String(i), ratio));
  const groups = groupMarks(marks, 0.05);
  assert.deepEqual(ids(groups), ["0", "4"]);
  assert.deepEqual(groups.map(({ ratio, end }) => [ratio, end]), [[0, 0.09], [0.5, 0.5]]);
});

test("담은 절이 없으면 표시도 없다", () => {
  assert.deepEqual(groupMarks([], 0.05), []);
});
