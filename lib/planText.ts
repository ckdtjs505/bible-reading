import type { Plan } from "@/type/biblePlan";

// 책 이름과 장을 화면에 보일 글자로 만든다
export const formatRange = (start: string | number, end: string | number) => {
  if (!Number(start) || !Number(end)) return "";
  return Number(start) === Number(end) ? `${start}장` : `${start}-${end}장`;
};

// 일정에 들어 있는 줄바꿈("\n" 글자 또는 진짜 줄바꿈)을 책 이름에서 지운다
export const cleanBook = (book: string) => book.replace(/\\n|\n/g, "");

// 줄이 바뀌어도 책 이름과 장은 떨어지지 않게 붙임 공백을 쓴다
export const formatPlan = (plan: Plan) =>
  plan.verseRange
    .map(({ book, start, end }) => `${cleanBook(book)} ${formatRange(start, end)}`.trim().replaceAll(" ", "\u00a0"))
    .join(", ");
