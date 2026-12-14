import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getKstToday } from "@/lib/server-utils";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";

const NEARBY = 30 * 24 * 60 * 60 * 1000;

// 이름별로 읽은 일차만 돌려준다 (말씀과 기도는 보내지 않는다)
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const { names, daycounts } = body ?? {};
    if (
      !Array.isArray(names) || names.length > 500 || !names.every((n) => typeof n === "string") ||
      !Array.isArray(daycounts) || daycounts.length > 31 || !daycounts.every((d) => Number.isInteger(d))
    ) {
      return NextResponse.json({ error: "이름과 일차 목록이 올바르지 않습니다." }, { status: 400 });
    }

    await dbConnect();
    const { year, month, day } = getKstToday();
    const schedules = await Schedule.find({
      year: String(year),
      daycount: { $in: daycounts.map(String) },
    }).select("index date").lean();

    // 일차는 한 해 안에서도 1부터 다시 시작하므로 오늘과 가까운 일정만 본다
    const today = Date.UTC(year, month - 1, day);
    const indexes = schedules
      .filter(({ date }) => {
        const [y, m, d] = date.split("-").map(Number);
        return Math.abs(Date.UTC(y, m - 1, d) - today) <= NEARBY;
      })
      .map(({ index }) => index);

    const records = await ReadingRecord.find({
      name: { $in: names },
      year: String(year),
      index: { $in: indexes },
    }).select("name daycount").lean();

    const result: Record<string, number[]> = Object.fromEntries(names.map((name) => [name, []]));
    records.forEach(({ name, daycount }) => result[name].push(Number(daycount)));
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to fetch reading status:", error);
    return NextResponse.json({ error: "현황을 불러오지 못했습니다." }, { status: 500 });
  }
}
