import assert from "node:assert/strict";
import test from "node:test";
import { dayRecordVerses, findFootprints, parseVerses, countSharedVerses } from "../lib/footprints.ts";

const psalm23 = [1, 2, 3, 4, 5, 6].map((verse) => ({ book: "시편", chapter: 23, verse }));
const word = (year: string, Timestamp: string, myMessage: string, index = "1") => ({ year, index, Timestamp, myMessage });

test("담은 기록이 없으면 아무것도 표시하지 않는다", () => {
  assert.equal(findFootprints([], psalm23, "2026").size, 0);
  assert.deepEqual(dayRecordVerses([], "2026", "1"), []);
});

test("올해 담은 구절은 발자국이 아니다(하이라이트가 맡는다)", () => {
  const records = [word("2026", "2026. 12. 15", "시편\n23:4 내가 사망의 음침한 골짜기로")];
  assert.equal(findFootprints(records, psalm23, "2026").size, 0);
});

test("작년 일정에서 담은 구절에 담은 연·월이 붙는다", () => {
  const records = [word("2025", "2025. 3. 9", "시편\n23:4 내가 사망의 음침한 골짜기로")];
  assert.deepEqual(findFootprints(records, psalm23, "2026").get("시편-23-4"), {
    year: 2025,
    month: 3,
    label: true,
  });
});

test("여러 해 담았으면 가장 최근의 지난해 기록 하나만", () => {
  const records = [
    word("2026", "2026. 3. 2", "시편\n23:4 올해"), // 올해는 발자국이 아니다
    word("2025", "2025. 3. 9", "시편\n23:4 작년"),
    word("2024", "2024. 3. 1", "시편\n23:4 재작년"),
  ];
  const found = findFootprints(records, psalm23, "2026");
  assert.equal(found.size, 1);
  assert.deepEqual(found.get("시편-23-4"), { year: 2025, month: 3, label: true });
});

test("번역본이 달라도 책·장·절이 같으면 표시한다", () => {
  const records = [word("2025", "2025. 3. 9", "시편\n23:4 내가 죽음의 그림자가 드리운 골짜기를 지나갈지라도")];
  assert.ok(findFootprints(records, psalm23, "2026").has("시편-23-4"));
});

test("장·절이 같아도 책이 다르면 표시하지 않는다", () => {
  const records = [word("2025", "2025. 3. 9", "잠언\n23:4 부자 되기에 애쓰지 말고")];
  assert.equal(findFootprints(records, psalm23, "2026").size, 0);
});

test("여러 절을 한 번에 담았으면 문구는 화면의 마지막 절에만", () => {
  const records = [word("2025", "2025. 3. 9", "시편\n23:1 가\n23:2 나\n23:3 다")];
  const found = findFootprints(records, psalm23, "2026");
  assert.deepEqual([...found.keys()], ["시편-23-1", "시편-23-2", "시편-23-3"]);
  assert.deepEqual([...found.values()].map(({ label }) => label), [false, false, true]);
});

test("같은 기록이라도 떨어진 절은 저마다 문구를 단다", () => {
  const records = [word("2025", "2025. 3. 9", "시편\n23:1 가\n23:2 나\n23:5 마")];
  const found = findFootprints(records, psalm23, "2026");
  assert.deepEqual([...found.values()].map(({ label }) => label), [false, true, true]);
});

test("다른 때 담은 절은 저마다 문구를 단다", () => {
  const records = [word("2025", "2025. 3. 9", "시편\n23:1 가"), word("2024", "2024. 5. 1", "시편\n23:2 나")];
  const found = findFootprints(records, psalm23, "2026");
  assert.equal(found.get("시편-23-1")?.label, true);
  assert.equal(found.get("시편-23-2")?.label, true);
});

test("출처를 읽을 수 없는 기록은 표시하지 않는다", () => {
  const records = [
    word("2025", "날짜 없음", "시편\n23:4 가"),
    word("2025", "2025. 3. 9", "모르는책\n23:4 가"),
    word("2025", "2025. 3. 9", "시편 23편 4절이 좋았다"),
  ];
  assert.equal(findFootprints(records, psalm23, "2026").size, 0);
});

test("그날 분량의 기록만 하이라이트로 가져온다", () => {
  const records = [
    word("2026", "2026. 12. 1", "시편\n23:4 올해 그날", "335"),
    word("2025", "2025. 12. 1", "시편\n23:5 작년 같은 번호", "335"),
    word("2026", "2026. 11. 30", "시편\n23:1 올해 전날", "334"),
  ];
  assert.deepEqual(dayRecordVerses(records, "2026", "335"), [
    { book: "시편", chapter: 23, verse: 4, content: "올해 그날" },
  ]);
});

test("앱이 만드는 여러 책 기록을 본문까지 읽는다", () => {
  assert.deepEqual(parseVerses("시편\n23:4 가\n23:5 나 다\n\n잠언\n3:5 라"), [
    { book: "시편", chapter: 23, verse: 4, content: "가" },
    { book: "시편", chapter: 23, verse: 5, content: "나 다" },
    { book: "잠언", chapter: 3, verse: 5, content: "라" },
  ]);
});

test("함께 머문 말씀: 절마다 담은 사람 수, 한 기록 안 중복은 한 번", () => {
  const messages = ["시편\n23:4 가\n23:4 가", "시편\n23:1 나\n23:4 가", "시편\n23:1 나", "시편\n23:1 나\n\n잠언\n3:5 다", "시편\n23:4 가"];
  assert.deepEqual(
    countSharedVerses(messages).map(({ book, verse, count }) => [book, verse, count]),
    [["시편", 4, 3], ["시편", 1, 3]],
  );
});

test("함께 머문 말씀: 3명 미만인 절은 사람 수를 내보내지 않는다", () => {
  const messages = ["시편\n23:4 가\n23:1 나", "시편\n23:4 가", "시편\n23:4 가\n23:1 나"];
  assert.deepEqual(countSharedVerses(messages).map(({ verse }) => verse), [4]);
  assert.deepEqual(countSharedVerses([]), []);
});
