import { NextResponse } from "next/server";
import dbConnect from "@/lib/server/db";
import { orderGroupMates } from "@/lib/groups";
import { getKstMidnight, getKstToday } from "@/lib/date";
import { namePrefixPattern } from "@/lib/server/recordInput";
import Member from "@/models/Member";
import ReadingRecord from "@/models/ReadingRecord";

const MAX_NAMES = 6; // 자동완성으로 보여 줄 최대 이름 수
// 가나다순 비교
const byKorean = (a: string, b: string) => a.localeCompare(b, "ko");

// 받는 사람 이름 자동완성. 내 조 사람을 먼저 보여 준다
// 명단 전체를 내보내지 않게, 글자를 안 쳤을 때는 내 조 사람만 돌려준다
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const q = params.get("q")?.trim() ?? "";
    const me = params.get("me")?.trim() ?? "";
    if (q.length > 50 || me.length > 50) return NextResponse.json({ names: [] }); // 너무 긴 값은 찾지 않는다

    await dbConnect();
    // 올해까지의 명단 중 가장 최근 해에서 내 조를 찾는다. 연말에 미리 넣은 내년 조는 새해부터 쓴다
    const thisYear = String(getKstToday().year);
    const mine = me
      ? await Member.findOne({ name: me, year: { $lte: thisYear } }).sort({ year: -1 }).select("year group").lean()
      : null;
    // 같은 해·같은 조의 다른 사람들
    const mateNames = mine
      ? (await Member.find({ year: mine.year, group: mine.group, name: { $ne: me } }).select("name").lean()).map(
          ({ name }) => name,
        )
      : [];

    // 글자 없이 부르면 조원 버튼용: 조원마다 오늘 기록 시각을 붙인다. 금방 바뀌어 캐시를 짧게 둔다
    if (!q) {
      const todayTimes = mateNames.length
        ? await ReadingRecord.find({ name: { $in: mateNames }, recordedAt: { $gte: getKstMidnight(new Date()) } })
            .select("name recordedAt")
            .lean()
        : [];
      return NextResponse.json(
        { names: [], mates: orderGroupMates(mateNames, todayTimes) },
        { headers: { "Cache-Control": "public, s-maxage=30" } },
      );
    }

    // 친 글자로 시작하는 조원 이름
    const groupNames = mateNames.filter((name) => name.startsWith(q)).sort(byKorean);
    // 그 밖에 기록한 적 있는 이름 가운데 친 글자로 시작하는 것(나와 조원은 빼고)
    const others: string[] = (await ReadingRecord.distinct("name", { name: namePrefixPattern(q) }))
      .filter((name: string) => name !== me && !groupNames.includes(name))
      .sort(byKorean);

    // 조원 먼저, 다음에 나머지. 최대 6개
    const names = [
      ...groupNames.map((name) => ({ name, sameGroup: true })),
      ...others.map((name) => ({ name, sameGroup: false })),
    ].slice(0, MAX_NAMES);
    return NextResponse.json(
      { names },
      // 같은 요청은 잠깐 CDN이 대신 답한다
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
    );
  } catch (error) {
    console.error("Failed to fetch names:", error);
    return NextResponse.json({ error: "이름을 불러오지 못했습니다." }, { status: 500 });
  }
}
