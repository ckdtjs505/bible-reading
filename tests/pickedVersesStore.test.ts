import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// Node에는 localStorage가 없어 가짜를 둔다. 스토어가 만들어질 때 읽으므로 그 전에 넣고 불러온다
const saved = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  },
});
const { usePickedVersesStore } = await import("../stores/pickedVersesStore.ts");

const DAY = 24 * 60 * 60 * 1000;
const verse = (n: number) => ({ book: "창세기", chapter: 1, verse: n, content: `${n}절` });
const { addVerse, removeVerse } = usePickedVersesStore.getState();
// 그날 담은 절 번호. 만진 적 없는 날은 undefined
const picked = (date: string) => usePickedVersesStore.getState().verses[date]?.map((v) => v.verse);

beforeEach(() => usePickedVersesStore.setState({ verses: {} }));

test("구절을 담고 뺀다. 같은 구절은 한 번만 담긴다", () => {
  addVerse("2026-12-1", verse(1));
  addVerse("2026-12-1", verse(1));
  addVerse("2026-12-1", verse(2));
  assert.deepEqual(picked("2026-12-1"), [1, 2]);
  removeVerse("2026-12-1", verse(1));
  assert.deepEqual(picked("2026-12-1"), [2]);
});

test("모두 뺀 날은 다른 날 구절을 담아도 빈 목록으로 남는다", () => {
  addVerse("2026-12-1", verse(1));
  removeVerse("2026-12-1", verse(1));
  addVerse("2026-12-2", verse(3));
  assert.deepEqual(picked("2026-12-1"), []);
});

test("담은 지 30일이 지난 구절은 새로 담을 때 치운다", () => {
  const old = Date.now() - 31 * DAY;
  usePickedVersesStore.setState({
    verses: {
      "2026-11-1": [{ ...verse(1), createAt: old }],
      "2026-11-2": [{ ...verse(1), createAt: old }, { ...verse(2), createAt: Date.now() }],
    },
  });
  addVerse("2026-12-2", verse(3));
  assert.equal(picked("2026-11-1"), undefined);
  assert.deepEqual(picked("2026-11-2"), [2]);
});
