import { bookKeyNumber } from "../constants/bibleNumber.ts";

type RecordVerse = { book: string; chapter: number; verse: number; content: string };

// 담은 구절을 책별로 묶는다. 책은 성경 순서, 구절은 장·절 순서다
export const groupByBook = (verses: RecordVerse[]): [string, RecordVerse[]][] => {
  const books = new Map<string, RecordVerse[]>();
  for (const verse of verses) books.set(verse.book, [...(books.get(verse.book) ?? []), verse]);
  return [...books]
    .map(([book, list]): [string, RecordVerse[]] => [
      book,
      list.sort((a, b) => a.chapter - b.chapter || a.verse - b.verse),
    ])
    .sort(([bookA], [bookB]) => bookKeyNumber(bookA) - bookKeyNumber(bookB));
};

// 서버에 저장하는 "내 말씀" 글. 담은 구절이 없으면 빈 글
export const formatMyMessage = (verses: RecordVerse[]) =>
  groupByBook(verses)
    .map(([book, list]) =>
      [book, ...list.map(({ chapter, verse, content }) => `${chapter}:${verse} ${content}`)].join("\n"),
    )
    .join("\n\n");

type RecordText = {
  name: string;
  day: number;
  myMessage: string;
  // 안 쓰기로 한 기도는 null
  prayForUser: string | null;
  pray: string | null;
};

// 카톡 단톡방에 붙여넣을 글
export const formatRecordText = ({ name, day, myMessage, prayForUser, pray }: RecordText) =>
  (prayForUser === null ? "" : `💝앞사람을  위한 기도 \n${prayForUser}\n\n`) +
  `🌸 이름 : ${name} \n\n` +
  `📖 오늘 내게 주신 말씀 \n${myMessage}\n\n` +
  (pray === null ? "" : `🙏 한줄기도 \n${pray} \n\n`) +
  `제 ${day}일차 완료했습니다.`;
