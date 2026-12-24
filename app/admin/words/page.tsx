import Link from "next/link";
import { requireAdmin } from "@/lib/server/adminAuth";
import dbConnect from "@/lib/server/db";
import { cleanBook, formatRange } from "@/lib/plan";
import { formatKstDate, getKstToday } from "@/lib/date";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";
import PrintButton from "./print-button";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const text = (value: Params[string]) => (typeof value === "string" ? value.trim() : "");

// 한 사람이 담은 말씀과 한줄기도를 인쇄용으로 모은다. 앞사람을 위한 기도는 다른 사람 이야기라 넣지 않는다
// 전체를 한 번에 모으면 수만 건이라 느려서, 한 사람씩 뽑고 이전/다음으로 넘긴다
export default async function AdminWordsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const year = /^\d{4}$/.test(text(params.year)) ? text(params.year) : String(getKstToday().year);
  const name = text(params.name).slice(0, 50);

  // 말씀이나 한줄기도 중 하나라도 쓴 기록
  const written = { year, $or: [{ myMessage: { $nin: ["", null] } }, { pray: { $nin: ["", null] } }] };

  await dbConnect();
  // 이름 목록은 늘 읽고, 고른 사람의 기록과 그해 일정은 이름을 골랐을 때만 읽는다
  const [names, records, schedules] = await Promise.all([
    ReadingRecord.distinct("name", written),
    name ? ReadingRecord.find({ ...written, name }).select("index daycount myMessage pray recordedAt").lean() : [],
    name ? Schedule.find({ year }).select("index book start end").lean() : [],
  ]);
  names.sort((a, b) => a.localeCompare(b, "ko"));
  const at = names.indexOf(name); // 고른 사람이 몇 번째인지(이전/다음 링크용). 없으면 -1
  const hrefOf = (who: string) => `/admin/words?${new URLSearchParams({ year, name: who })}`;
  const list = records.sort((a, b) => Number(a.index) - Number(b.index)); // 분량 순서대로

  // 한 분량에 여러 책이 있으면 일정 문서가 여러 개다
  const passages = new Map<string, string[]>();
  for (const { index, book, start, end } of schedules) {
    passages.set(index, [...(passages.get(index) ?? []), `${cleanBook(book)} ${formatRange(start, end)}`.trim()]);
  }

  const pageLink = "inline-flex min-h-11 items-center rounded bg-gray-100 px-4 text-sm font-medium text-gray-700 hover:bg-gray-200";

  return (
    <div className="mx-auto max-w-3xl">
      {/* 인쇄 용지와 여백 */}
      <style>{"@page { size: A4; margin: 18mm 16mm; }"}</style>

      {/* 고르기·인쇄 버튼은 인쇄하지 않는다 */}
      <div className="mb-8 print:hidden">
        <h1 className="text-2xl font-bold text-gray-800">말씀 모아보기 인쇄</h1>
        <p className="mt-1 text-gray-700">
          {year}년 · 말씀이나 기도를 남긴 {names.length}명{at >= 0 && ` 중 ${at + 1}번째`}
        </p>
        <form action="/admin/words" className="mt-4 flex flex-wrap items-center gap-2">
          <input type="hidden" name="year" value={year} />
          <select
            key={name}
            name="name"
            defaultValue={name}
            aria-label="이름 고르기"
            className="min-h-11 rounded border border-gray-400 bg-white px-3 text-base"
          >
            <option value="" disabled>이름을 고르세요</option>
            {names.map((who) => <option key={who} value={who}>{who}</option>)}
          </select>
          <button className="min-h-11 rounded bg-gray-700 px-4 text-sm font-medium text-white hover:bg-gray-800">보기</button>
          {at > 0 && <Link href={hrefOf(names[at - 1])} className={pageLink}>← {names[at - 1]}</Link>}
          {at >= 0 && at < names.length - 1 && <Link href={hrefOf(names[at + 1])} className={pageLink}>{names[at + 1]} →</Link>}
        </form>
        {list.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <PrintButton />
            <span className="text-sm text-gray-600">인쇄 창에서 대상을 &lsquo;PDF로 저장&rsquo;으로, &lsquo;머리글과 바닥글&rsquo;은 끄면 깔끔해요.</span>
          </div>
        )}
      </div>

      {name && list.length === 0 && <p className="text-gray-600">{name}님이 {year}년에 담은 말씀이나 기도가 없습니다.</p>}

      {/* 인쇄되는 부분: 이름과 기간, 일차별 말씀과 기도. break-inside-avoid로 한 일차가 두 쪽에 갈리지 않게 */}
      {list.length > 0 && (
        <section className="ph-no-capture text-gray-900">
          <header className="mb-8 border-b-2 border-gray-900 pb-4">
            <p className="text-sm tracking-widest text-gray-600">{year} 함온성 말씀 모아보기</p>
            <h2 className="mt-2 text-3xl font-bold">{name}</h2>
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
      )}
    </div>
  );
}
