import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { parseRecordInput } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";

// 그 사람이 읽은 일정 번호 목록
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get("userName")?.trim();
    const year = searchParams.get("year");

    if (!name || !year) {
      return NextResponse.json(
        { error: "userName과 year 파라미터가 필요합니다." },
        { status: 400 },
      );
    }

    await dbConnect();
    const records = await ReadingRecord.find({ name, year }).select("index").lean();
    return NextResponse.json({ indexes: records.map(({ index }) => index) });
  } catch (error) {
    console.error("Failed to fetch records:", error);
    return NextResponse.json({ error: "기록을 불러오지 못했습니다." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input = parseRecordInput(await request.json().catch(() => null));
    if (!input) {
      return NextResponse.json({ error: "기록 내용이 올바르지 않습니다." }, { status: 400 });
    }

    await dbConnect();
    const { name, year, index, ...texts } = input;
    const schedule = await Schedule.findOne({ year, index }).select("daycount").lean();
    if (!schedule) {
      return NextResponse.json({ error: "일정에 없는 분량입니다." }, { status: 400 });
    }

    // 다시 기록할 때 비워 보낸 칸은 이전 글을 지우지 않는다
    const filledTexts = Object.fromEntries(
      Object.entries(texts).filter(([, text]) => text.trim()),
    );
    await ReadingRecord.updateOne(
      { name, year, index },
      { $set: { ...filledTexts, daycount: schedule.daycount, recordedAt: new Date() } },
      { upsert: true },
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to save record:", error);
    return NextResponse.json({ error: "기록을 저장하지 못했습니다." }, { status: 500 });
  }
}
