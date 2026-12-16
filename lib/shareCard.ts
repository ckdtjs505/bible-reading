import type { Plan } from "@/type/biblePlan";
import { cleanBook, formatRange } from "./readingProgress.ts";

// 카카오톡 같은 곳에 링크를 붙이면 나오는 카드
export const shareCard = {
  title: "함온성",
  description: "함께하는 온라인 성경통독",
  type: "website" as const,
  images: [{ url: "https://bible-reading-nu.vercel.app/mainlogo.png" }],
};

// 카드는 대화방에 계속 남으므로 "오늘" 대신 날짜를 적는다. 읽을 말씀이 없는 날은 기본 카드
export const planShareCard = (plan: Plan | null) => {
  if (!plan) return shareCard;
  const [, month, day] = plan.date.split("-");
  const passage = plan.verseRange
    .map(({ book, start, end }) => `${cleanBook(book)} ${formatRange(start, end)}`.trim())
    .join(", ");
  return {
    ...shareCard,
    title: `${month}월 ${day}일 말씀 · ${passage}`,
    description: `함온성 ${plan.daycount ? `${plan.daycount}일차 · ` : ""}${shareCard.description}`,
  };
};
