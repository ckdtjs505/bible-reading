import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import "./fakeLocalStorage.ts";
import { usePrayerInputStore } from "../stores/prayerInputStore.ts";

const DAY = 24 * 60 * 60 * 1000;
const { setInput } = usePrayerInputStore.getState();
const inputs = () => usePrayerInputStore.getState().inputs;

beforeEach(() => usePrayerInputStore.setState({ inputs: {} }));

test("바뀐 칸만 고치고 나머지 칸과 다른 날 글은 그대로 둔다", () => {
  setInput("2026-12-1", { pray: "감사" });
  setInput("2026-12-1", { prayForName: "앞사람" });
  setInput("2026-12-2", { prayForUser: "평안" });
  const { updatedAt, ...input } = inputs()["2026-12-1"];
  assert.deepEqual(input, { pray: "감사", prayForUser: "", prayForName: "앞사람" });
  assert.ok(Date.now() - updatedAt < 1000);
  assert.equal(inputs()["2026-12-2"].prayForUser, "평안");
});

test("칸을 모두 비우면 그날 글을 지운다", () => {
  setInput("2026-12-1", { pray: "감사" });
  setInput("2026-12-1", { pray: "" });
  assert.deepEqual(inputs(), {});
});

test("30일 동안 고치지 않은 글은 치우고, 받는 사람 칸이 없던 예전 글은 남긴다", () => {
  usePrayerInputStore.setState({
    inputs: {
      "2026-11-1": { pray: "오래됨", prayForUser: "", updatedAt: Date.now() - 31 * DAY },
      "2026-11-30": { pray: "최근", prayForUser: "", updatedAt: Date.now() - 2 * DAY },
    },
  });
  setInput("2026-12-1", { pray: "감사" });
  assert.deepEqual(Object.keys(inputs()), ["2026-11-30", "2026-12-1"]);
});

test("쓴 글만 기기에 저장한다", () => {
  setInput("2026-12-1", { pray: "감사" });
  assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem("prayerInput")!).state), ["inputs"]);
});
