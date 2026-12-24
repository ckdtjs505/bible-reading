import { NextResponse } from "next/server";
import { briefingPrompt, buildBriefingFacts, createBriefingCache, fallbackBriefing } from "@/lib/briefing";
import dbConnect from "@/lib/server/db";
import { toComparableDate, toKstDateKey } from "@/lib/date";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";

export const dynamic = "force-dynamic";

// AI에게 주는 말투 규칙. 어르신이 많이 쓰시므로 높임말과 쉬운 말로 쓴다
const SYSTEM = `당신은 교회 공동체가 함께 성경을 읽는 '함온성'의 따뜻한 안내자입니다.
방금 오늘 말씀을 기록한 분께 오늘 함온성 소식을 전합니다.
- 높임말로, 3~4문장, 모두 합쳐 160자 안팎의 쉬운 말로 씁니다.
- 받은 숫자와 구절만 씁니다. 받지 않은 숫자나 사실을 지어내지 않습니다.
- 함께 읽은 사람 수는 오늘이 아니라 지금까지 모인 수입니다. "오늘 N명"이라고 쓰지 말고 "지금까지 N명이 함께 읽었어요"처럼 씁니다.
- 가장 많이 담긴 말씀은 화면에 따로 보이므로 쓰지 않습니다. "~를 적어 주셨네요"처럼 이 분이 담은 구절을 짚는 말도 하지 않습니다.
- 마지막 문장은 이 분이 오늘 담은 말씀과 이어 줍니다. "오늘 담으신 말씀처럼"으로 시작해 그 구절의 짧은 말을 그대로 빌려 오고, 오늘 하루 할 수 있는 작고 구체적인 행동 하나를 부드럽게 권합니다.
  예: 오늘 담으신 말씀처럼 '서로 사랑하라'는 마음으로, 오늘 한 사람에게 따뜻한 안부를 건네 보는 건 어떨까요?
  "믿음을 지키세요", "인내하는 마음을 가지세요"처럼 마음가짐을 요구하거나 가르치는 말은 쓰지 않습니다.
  담은 말씀이 없으면 이 문장은 쓰지 않습니다.
- 그 밖의 성경 해설, 설교, 평가, 재촉은 하지 않습니다.
- "함께 읽고 있구나, 내일도 함께해야지" 하는 마음이 들게 씁니다.
- 내일 일정이 없으면 내일 분량이나 날짜 이야기를 하지 않습니다.
- 이모지는 쓰지 않거나 하나만 씁니다. 제목과 목록 없이 문장만 씁니다. 말씀을 빌려 올 때만 작은따옴표를 씁니다.`;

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
    // 한국 시간 내일. 날짜는 0을 채우지 않은 "2026-12-24" 꼴
    const tomorrowKey = toKstDateKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
    const tomorrowYear = tomorrowKey.split("-")[0];
    const [schedules, names, records] = await Promise.all([
      // 기록한 분량의 해와, 내일 일정이 있을 해(연말이면 다음 해)
      Schedule.find({ year: { $in: [year, tomorrowYear] } })
        .select("year index daycount date book start end")
        .lean(),
      // 이 분량을 지금까지 기록한 사람 수. 일정이 끝난 뒤 밀린 분량을 읽어도 맞는 숫자다
      ReadingRecord.distinct("name", { year, index }),
      // /api/sharedVerse와 같은 셈
      ReadingRecord.find({ year, index, myMessage: { $nin: ["", null] } }).select("myMessage").lean(),
    ]);

    const today = schedules.find((s) => s.year === year && s.index === index && Number(s.start) > 0);
    if (!today) return NextResponse.json({ error: "그날 분량을 찾지 못했습니다." }, { status: 404 });
    // 여러 권을 읽는 날은 같은 날짜로 여러 줄이다
    const todayRows = schedules.filter((s) => s.date === today.date && Number(s.start) > 0);
    // 한국 시간 내일 일정이 있을 때만 말한다. 며칠 뒤 일정을 "내일"이라 부르지 않는다
    const tomorrowRows = schedules.filter((s) => toComparableDate(s.date) === toComparableDate(tomorrowKey));
    const next = tomorrowRows.length ? tomorrowRows : null;

    const facts = buildBriefingFacts({
      plan: { daycount: today.daycount, ranges: todayRows },
      next,
      readerCount: names.length,
      messages: records.map((r) => r.myMessage),
      myMessage,
    });
    const prompt = briefingPrompt(facts);
    let text = aiCache.get(prompt);
    if (!text) {
      const written = await writeWithAI(prompt);
      if (written) aiCache.set(prompt, written);
      text = written ?? fallbackBriefing(facts);
    }
    // 가장 많이 담은 말씀은 AI를 거치지 않고 본문 그대로 준다
    return NextResponse.json({ text, top: facts.top });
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
