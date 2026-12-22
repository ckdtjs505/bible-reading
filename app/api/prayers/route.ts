import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { formatKstDate } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";

// 다른 사람이 나를 위해 쓴 기도, 최신순
export async function GET(request: Request) {
  try {
    const name = new URL(request.url).searchParams.get("userName")?.trim();
    if (!name) {
      return NextResponse.json({ error: "userName 파라미터가 필요합니다." }, { status: 400 });
    }

    await dbConnect();
    const records = await ReadingRecord.find({
      prayForName: name, // 받는 사람이 나
      name: { $ne: name }, // 나 자신에게 쓴 것은 빼고
      prayForUser: { $nin: ["", null] }, // 기도 글이 있는 것만
    })
      .select("name year daycount recordedAt prayForUser")
      .sort({ recordedAt: -1, _id: -1 })
      .limit(300) // 너무 많이 내보내지 않게 최근 300개까지
      .lean();

    // 화면에서 쓰는 모양(PrayerForMe)으로 바꾼다
    return NextResponse.json({
      prayers: records.map((r) => ({
        id: String(r._id),
        from: r.name,
        year: r.year,
        daycount: r.daycount,
        date: formatKstDate(r.recordedAt),
        at: r.recordedAt.getTime(),
        text: r.prayForUser,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch prayers:", error);
    return NextResponse.json({ error: "기도를 불러오지 못했습니다." }, { status: 500 });
  }
}
