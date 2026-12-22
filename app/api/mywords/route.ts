import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { formatKstDate } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";

// 내 말씀 모아보기: 그 사람이 담은 말씀 전부(모든 해). 본문 하이라이트·발자국도 이것을 쓴다
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userName = searchParams.get("userName")?.trim();

    if (!userName) {
      return NextResponse.json(
        { error: "userName 파라미터가 필요합니다." },
        { status: 400 }
      );
    }

    await dbConnect();

    // 말씀을 담은 기록만 최신순으로
    const records = await ReadingRecord.find({ name: userName, myMessage: { $nin: ["", null] } })
      .select("year index daycount recordedAt myMessage")
      .sort({ recordedAt: -1, _id: -1 })
      .lean();
    // 화면 코드가 쓰는 이름(daycnt, Timestamp)에 맞춘다. 날짜는 한국 시간 "2026. 3. 5"
    const userWords = records.map(({ year, index, daycount, recordedAt, myMessage }) => ({
      year,
      index,
      daycnt: daycount,
      Timestamp: formatKstDate(recordedAt),
      myMessage,
    }));

    return NextResponse.json({ success: true, data: userWords });
  } catch (error) {
    console.error("Failed to fetch my words:", error);
    return NextResponse.json(
      { error: "데이터를 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
