import { NextResponse } from "next/server";
import { briefingPrompt, buildBriefingFacts, createBriefingCache, fallbackBriefing } from "@/lib/briefing";
import dbConnect from "@/lib/db";
import { countSharedVerses } from "@/lib/footprints";
import { dateNum, kstDateKey } from "@/lib/planDays";
import { getKstMidnight } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";

export const dynamic = "force-dynamic";

// AI에게 주는 말투 규칙. 어르신이 많이 쓰시므로 높임말과 쉬운 말로 쓴다
const SYSTEM = `당신은 교회 공동체가 함께 성경을 읽는 '함온성'의 따뜻한 안내자입니다.
방금 오늘 말씀을 기록한 분께 오늘 함온성 소식을 전합니다.
- 높임말로, 3문장, 모두 합쳐 120자 안팎의 쉬운 말로 씁니다.
- 받은 숫자와 구절만 씁니다. 받지 않은 숫자나 사실을 지어내지 않습니다.
- 성경 해설, 설교, 평가, 재촉은 하지 않습니다.
- "함께 읽고 있구나, 내일도 함께해야지" 하는 마음이 들게 씁니다.
- 이모지는 쓰지 않거나 하나만 씁니다. 제목, 목록, 따옴표 없이 문장만 씁니다.`;

const MAX_MESSAGE = 2000;

// 오늘 인원이 바뀌면 프롬프트도 바뀌므로 몇 분만 들고 있어도 숫자는 맞다
const aiCache = createBriefingCache(5 * 60 * 1000);

// 기록 완료 창의 "오늘 함온성 소식". 숫자는 여기서 세고 AI는 문장만 쓴다.
// 이름과 기도 글은 받지도 보내지도 않는다
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { year, index, myMessage } = body ?? {};
  if (
    typeof year !== "string" || !/^\d{4}$/.test(year) ||
    typeof index !== "string" || !/^\d{1,4}$/.test(index) ||
    typeof myMessage !== "string" || myMessage.length > MAX_MESSAGE
  ) {
    return NextResponse.json({ error: "year, index, myMessage가 필요합니다." }, { status: 400 });
  }

  try {
    await dbConnect();
    const y = Number(year);
    const todayKey = kstDateKey(new Date());
    const thisYear = Number(todayKey.split("-")[0]);
    const [schedules, names, records] = await Promise.all([
      // 기록한 분량의 해와, 내일 일정을 찾을 올해·내년(연말)
      Schedule.find({ year: { $in: [year, String(thisYear), String(thisYear + 1)] } })
        .select("year index daycount date book start end")
        .lean(),
      // /api/todayCount와 같은 셈
      ReadingRecord.distinct("name", {
        year: { $in: [y - 1, y, y + 1].map(String) },
        recordedAt: { $gte: getKstMidnight(new Date()) },
      }),
      // /api/sharedVerse와 같은 셈
      ReadingRecord.find({ year, index, myMessage: { $nin: ["", null] } }).select("myMessage").lean(),
    ]);

    const today = schedules.find((s) => s.year === year && s.index === index && Number(s.start) > 0);
    if (!today) return NextResponse.json({ error: "그날 분량을 찾지 못했습니다." }, { status: 404 });
    // 여러 권을 읽는 날은 같은 날짜로 여러 줄이다
    const todayRows = schedules.filter((s) => s.date === today.date && Number(s.start) > 0);
    // 내일 분량은 기록한 분량이 아니라 한국 시간 오늘 다음으로 일정이 있는 가장 가까운 날(밀린 분량을 기록해도 같다)
    const nextDate = schedules
      .map((s) => s.date)
      .filter((d) => dateNum(d) > dateNum(todayKey))
      .sort((a, b) => dateNum(a) - dateNum(b))[0];
    const next = nextDate ? schedules.filter((s) => s.date === nextDate) : null;

    const facts = buildBriefingFacts({
      plan: { daycount: today.daycount, ranges: todayRows },
      next,
      todayCount: names.length,
      shared: countSharedVerses(records.map((r) => r.myMessage)),
      myMessage,
    });
    const prompt = briefingPrompt(facts);
    let text = aiCache.get(prompt);
    if (!text) {
      const written = await writeWithAI(prompt);
      if (written) aiCache.set(prompt, written);
      text = written ?? fallbackBriefing(facts);
    }
    return NextResponse.json({ text });
  } catch (error) {
    console.error("Failed to make briefing:", error);
    return NextResponse.json({ error: "오늘 소식을 만들지 못했습니다." }, { status: 500 });
  }
}

// Google Gemini(generateContent REST)로 쓴다. 모델은 GEMINI_MODEL로 바꿀 수 있다
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// 키가 없거나, 5초 안에 못 쓰거나, 막히면 null(정해진 문장으로 대신한다)
const writeWithAI = async (prompt: string) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 1024 },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error("Briefing AI failed:", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = await res.json();
    const candidate = data.candidates?.[0];
    // 끝까지 쓴 글만 쓴다(안전 필터로 막히거나 길이에서 잘리면 버린다)
    if (candidate?.finishReason !== "STOP") return null;
    const text = (candidate.content?.parts ?? [])
      .map((part: { text?: string; thought?: boolean }) => (part.thought ? "" : (part.text ?? "")))
      .join("")
      .trim();
    return text || null;
  } catch (error) {
    console.error("Briefing AI failed:", error);
    return null;
  }
};
