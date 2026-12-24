import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import dbConnect from "@/lib/server/db";
import { toKstDateKey } from "@/lib/date";
import { planOnKey } from "@/lib/dailyPlan";
import { planShareCard, shareCard } from "@/lib/shareCard";
import Schedule from "@/models/Schedule";
import type { ScheduleItem } from "@/type/biblePlan";

// 카카오톡이 첫 화면 링크를 읽어 갈 때만 대신 주는 화면(next.config.ts). 사람은 미리 만든 첫 화면을 그대로 본다.
// 미리 만들어 두면 카드의 날짜가 배포한 날에 멈춘다
export const dynamic = "force-dynamic";

// 날짜마다 따로 기억해 자정에 바로 바뀐다. 관리자가 고친 일정은 한 시간 안에 반영된다
const getPlan = unstable_cache(
  async (date: string) => {
    await dbConnect();
    return planOnKey(date, await Schedule.find({ date }).sort({ index: 1 }).lean<ScheduleItem[]>());
  },
  ["share-card-plan"],
  { revalidate: 3600 },
);

// 오늘(한국 시간) 분량으로 공유 카드를 만든다. 실패하면 기본 카드
export async function generateMetadata(): Promise<Metadata> {
  try {
    return { openGraph: planShareCard(await getPlan(toKstDateKey(new Date()))) };
  } catch (error) {
    console.error("Failed to build share card:", error);
    return { openGraph: shareCard };
  }
}

// 화면 내용은 쓰이지 않는다(카드만 쓴다). 혹시 사람이 오면 첫 화면으로 가는 링크
export default function SharePage() {
  return <Link href="/">함온성</Link>;
}
