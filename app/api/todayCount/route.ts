import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getKstMidnight, getKstToday } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";

export const dynamic = "force-dynamic";

// 오늘(한국 시간) 기록한 사람 수. 누구나 볼 수 있는 주소라 이름은 내보내지 않는다
export async function GET() {
  try {
    const { year } = getKstToday();
    await dbConnect();
    const names = await ReadingRecord.distinct("name", {
      // 연말연시에는 작년 분량을 이어 읽거나 내년 분량을 먼저 읽기도 한다
      year: { $in: [year - 1, year, year + 1].map(String) },
      recordedAt: { $gte: getKstMidnight(new Date()) },
    });
    return NextResponse.json({ count: names.length });
  } catch (error) {
    console.error("Failed to count today records:", error);
    return NextResponse.json({ error: "오늘 인원을 불러오지 못했습니다." }, { status: 500 });
  }
}
