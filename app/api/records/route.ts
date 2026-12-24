import { NextResponse } from "next/server";
import dbConnect from "@/lib/server/db";
import { parseRecordInput } from "@/lib/server/recordInput";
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
    const records = await ReadingRecord.find({ name, year }).select("index").lean(); // 분량 번호만
    return NextResponse.json({ indexes: records.map(({ index }) => index) });
  } catch (error) {
    console.error("Failed to fetch records:", error);
    return NextResponse.json({ error: "기록을 불러오지 못했습니다." }, { status: 500 });
  }
}

// 기록 저장. 같은 사람·분량이면 고쳐 쓰고, 없으면 새로 만든다(upsert)
export async function POST(request: Request) {
  try {
    // JSON이 아니거나 칸이 어긋나면 null
    const input = parseRecordInput(await request.json().catch(() => null));
    if (!input) {
      return NextResponse.json({ error: "기록 내용이 올바르지 않습니다." }, { status: 400 });
    }

    await dbConnect();
    const { name, year, index, ...texts } = input; // texts: 말씀·기도 글 칸들
    // 일차(daycount)는 브라우저 값을 믿지 않고 일정에서 가져온다
    const schedule = await Schedule.findOne({ year, index }).select("daycount").lean();
    if (!schedule) {
      return NextResponse.json({ error: "일정에 없는 분량입니다." }, { status: 400 });
    }

    // 다시 기록할 때 비워 보낸 칸은 이전 글을 지우지 않는다
    const filledTexts = Object.fromEntries(
      Object.entries(texts).filter(([, text]) => text.trim()),
    );
    // 받는 사람은 기도와 함께 바뀐다. 새 기도에 이름을 비우면 이전 사람에게 가지 않게 지운다
    if (texts.prayForUser.trim()) filledTexts.prayForName = texts.prayForName;
    else delete filledTexts.prayForName;
    // 기록 시각은 다시 기록할 때마다 지금으로 바뀐다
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
