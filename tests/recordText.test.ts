import assert from "node:assert/strict";
import test from "node:test";
import { formatMyMessage, formatRecordText } from "../lib/recordText.ts";

const verse = (book: string, chapter: number, verse: number) => ({ book, chapter, verse, content: `${book}${verse}` });

test("담은 순서와 상관없이 성경 순서, 장·절 순서로 적는다", () => {
  const verses = [verse("시편", 2, 1), verse("창세기", 10, 1), verse("창세기", 2, 3), verse("창세기", 2, 1)];
  assert.equal(formatMyMessage(verses), "창세기\n2:1 창세기1\n2:3 창세기3\n10:1 창세기1\n\n시편\n2:1 시편1");
  assert.equal(formatMyMessage([]), "");
});

test("안 쓰기로 한 기도는 카톡 글에서 빠지고, 쓰기로 했으면 비어 있어도 자리를 남긴다", () => {
  const base = { name: "홍길동", day: 3, myMessage: "창세기\n1:1 태초에" };
  assert.equal(
    formatRecordText({ ...base, prayForUser: null, pray: null }),
    "🌸 이름 : 홍길동 \n\n📖 오늘 내게 주신 말씀 \n창세기\n1:1 태초에\n\n제 3일차 완료했습니다.",
  );
  assert.equal(
    formatRecordText({ ...base, prayForUser: "건강", pray: "" }),
    "💝앞사람을  위한 기도 \n건강\n\n🌸 이름 : 홍길동 \n\n📖 오늘 내게 주신 말씀 \n창세기\n1:1 태초에\n\n🙏 한줄기도 \n \n\n제 3일차 완료했습니다.",
  );
});
