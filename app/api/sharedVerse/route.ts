import { NextResponse } from "next/server";
import dbConnect from "@/lib/server/db";
import { countSharedVerses } from "@/lib/footprints";
import ReadingRecord from "@/models/ReadingRecord";

// 그날 분량의 절마다 담은 사람 수. 이름과 글은 내보내지 않고 절과 사람 수만 준다
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") ?? "";
    const index = searchParams.get("index") ?? "";
    // 해는 네 자리, 분량 번호는 1~4자리 숫자만 받는다
    if (!/^\d{4}$/.test(year) || !/^\d{1,4}$/.test(index)) {
      return NextResponse.json({ error: "year와 index 파라미터가 필요합니다." }, { status: 400 });
    }

    await dbConnect();
    // 그 분량에 말씀을 담은 기록들의 '내 말씀' 글만 가져온다
    const records = await ReadingRecord.find({ year, index, myMessage: { $nin: ["", null] } })
      .select("myMessage")
      .lean();
    return NextResponse.json(
      { verses: countSharedVerses(records.map(({ myMessage }) => myMessage)) },
      // 기록은 하루 내내 조금씩 늘므로 몇 분 묵은 값이어도 된다
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    console.error("Failed to fetch shared verse:", error);
    return NextResponse.json({ error: "함께 머문 말씀을 불러오지 못했습니다." }, { status: 500 });
  }
}
