import { requireAdmin } from "@/lib/adminAuth";
import dbConnect from "@/lib/db";
import { cleanBook, formatRange } from "@/lib/planText";
import { formatKstDate, getKstToday } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";
import PrintButton from "./print-button";

export const dynamic = "force-dynamic";
// 이름 없이 열면 한 해 기록을 모두 읽는다
export const maxDuration = 60;

type Params = Record<string, string | string[] | undefined>;
const text = (value: Params[string]) => (typeof value === "string" ? value.trim() : "");

// 사람마다 담은 말씀과 한줄기도를 인쇄용으로 모은다. 앞사람을 위한 기도는 다른 사람 이야기라 넣지 않는다
export default async function AdminWordsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const year = /^\d{4}$/.test(text(params.year)) ? text(params.year) : String(getKstToday().year);
  const name = text(params.name).slice(0, 50);

  await dbConnect();
  const [records, schedules] = await Promise.all([
    ReadingRecord.find({
      year,
      ...(name && { name }),
      $or: [{ myMessage: { $nin: ["", null] } }, { pray: { $nin: ["", null] } }],
    })
      .select("name index daycount myMessage pray recordedAt")
      .lean(),
    Schedule.find({ year }).select("index book start end").lean(),
  ]);

  // 한 분량에 여러 책이 있으면 일정 문서가 여러 개다
  const passages = new Map<string, string[]>();
  for (const { index, book, start, end } of schedules) {
    passages.set(index, [...(passages.get(index) ?? []), `${cleanBook(book)} ${formatRange(start, end)}`.trim()]);
  }

  const people = new Map<string, typeof records>();
  for (const record of records) people.set(record.name, [...(people.get(record.name) ?? []), record]);
  const sorted = [...people.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "ko"))
    .map(([who, list]) => ({ who, list: list.sort((a, b) => Number(a.index) - Number(b.index)) }));

  return (
    <div className="mx-auto max-w-3xl">
      <style>{"@page { size: A4; margin: 18mm 16mm; }"}</style>

      <div className="mb-8 print:hidden">
        <h1 className="text-2xl font-bold text-gray-800">말씀 모아보기 인쇄</h1>
        <p className="mt-1 text-gray-700">
          {year}년 · {name ? `${name}님` : `${sorted.length}명 전체(사람마다 새 쪽)`} · 말씀과 한줄기도
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PrintButton />
          <span className="text-sm text-gray-600">인쇄 창에서 대상을 &lsquo;PDF로 저장&rsquo;으로, &lsquo;머리글과 바닥글&rsquo;은 끄면 깔끔해요.</span>
        </div>
      </div>

      {sorted.length === 0 && <p className="text-gray-600">{year}년에 담은 말씀이나 기도가 없습니다.</p>}

      {sorted.map(({ who, list }, i) => (
        <section key={who} className={`ph-no-capture text-gray-900 ${i > 0 ? "mt-16 break-before-page print:mt-0" : ""}`}>
          <header className="mb-8 border-b-2 border-gray-900 pb-4">
            <p className="text-sm tracking-widest text-gray-600">{year} 함온성 말씀 모아보기</p>
            <h2 className="mt-2 text-3xl font-bold">{who}</h2>
            <p className="mt-2 text-sm text-gray-600">
              {formatKstDate(list[0].recordedAt)} – {formatKstDate(list.at(-1)!.recordedAt)} · {list.length}일의 기록
            </p>
          </header>

          {list.map((record) => (
            <article key={record.index} className="break-inside-avoid border-b border-gray-200 py-5 last:border-0">
              <p className="mb-3 text-sm text-gray-600">
                <span className="font-bold text-gray-900">{record.daycount}일차</span>
                {passages.get(record.index) && <> · {passages.get(record.index)!.join(", ")}</>}
                {" · "}{formatKstDate(record.recordedAt)}
              </p>
              {record.myMessage && (
                <p className="whitespace-pre-wrap text-[15px] leading-8">{record.myMessage}</p>
              )}
              {record.pray && (
                <p className="mt-3 whitespace-pre-wrap border-l-2 border-gray-300 pl-3 text-sm leading-7 text-gray-700">
                  <span className="mr-2 font-bold text-gray-500">기도</span>
                  {record.pray}
                </p>
              )}
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
