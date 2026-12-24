import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import "./fakeLocalStorage.ts";
import { usePrayerDraftStore } from "../stores/prayerDraftStore.ts";

const DAY = 24 * 60 * 60 * 1000;
const { setDraft } = usePrayerDraftStore.getState();
const drafts = () => usePrayerDraftStore.getState().drafts;

beforeEach(() => usePrayerDraftStore.setState({ drafts: {} }));

test("바뀐 칸만 고치고 나머지 칸과 다른 날 초안은 그대로 둔다", () => {
  setDraft("2026-12-1", { pray: "감사" });
  setDraft("2026-12-1", { prayForName: "앞사람" });
  setDraft("2026-12-2", { prayForUser: "평안" });
  const { updatedAt, ...draft } = drafts()["2026-12-1"];
  assert.deepEqual(draft, { pray: "감사", prayForUser: "", prayForName: "앞사람" });
  assert.ok(Date.now() - updatedAt < 1000);
  assert.equal(drafts()["2026-12-2"].prayForUser, "평안");
});

test("칸을 모두 비우면 그날 초안을 지운다", () => {
  setDraft("2026-12-1", { pray: "감사" });
  setDraft("2026-12-1", { pray: "" });
  assert.deepEqual(drafts(), {});
});

test("30일 동안 고치지 않은 초안은 치우고, 받는 사람 칸이 없던 예전 초안은 남긴다", () => {
  usePrayerDraftStore.setState({
    drafts: {
      "2026-11-1": { pray: "오래됨", prayForUser: "", updatedAt: Date.now() - 31 * DAY },
      "2026-11-30": { pray: "최근", prayForUser: "", updatedAt: Date.now() - 2 * DAY },
    },
  });
  setDraft("2026-12-1", { pray: "감사" });
  assert.deepEqual(Object.keys(drafts()), ["2026-11-30", "2026-12-1"]);
});

test("초안만 기기에 저장한다", () => {
  setDraft("2026-12-1", { pray: "감사" });
  assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem("prayerDraft")!).state), ["drafts"]);
});
