import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { namePrefixPattern } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";

const MAX_NAMES = 6;

// 받는 사람 이름 자동완성. 명단 전체를 내보내지 않게 한 글자 이상 쳐야 하고 몇 개만 돌려준다
export async function GET(request: Request) {
  try {
    const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    if (!q || q.length > 50) return NextResponse.json({ names: [] });

    await dbConnect();
    // (name, year, index) 인덱스로 앞글자를 찾는다
    const names: string[] = await ReadingRecord.distinct("name", { name: namePrefixPattern(q) });
    return NextResponse.json(
      { names: names.sort((a, b) => a.localeCompare(b, "ko")).slice(0, MAX_NAMES) },
      // 같은 글자는 잠깐 CDN이 대신 답한다
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
    );
  } catch (error) {
    console.error("Failed to fetch names:", error);
    return NextResponse.json({ error: "이름을 불러오지 못했습니다." }, { status: 500 });
  }
}
