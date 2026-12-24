import assert from "node:assert/strict";
import { test } from "node:test";
import "./fakeLocalStorage.ts";

test("예전 이름으로 저장된 쓰던 기도를 새 이름으로 옮긴다", async () => {
  const draft = { pray: "쓰던 기도", prayForUser: "", prayForName: "", updatedAt: Date.now() };
  localStorage.setItem("prayerDraft", JSON.stringify({ state: { drafts: { "2026-12-1": draft } }, version: 0 }));
  // 스토어는 불러오는 순간 저장값을 읽으므로 옛 글을 넣은 뒤에 불러온다
  const { usePrayerInputStore } = await import("../stores/prayerInputStore.ts");
  assert.deepEqual(usePrayerInputStore.getState().inputs, { "2026-12-1": draft });
  assert.equal(localStorage.getItem("prayerDraft"), null);
});
