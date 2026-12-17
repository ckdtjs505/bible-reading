import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import dbConnect from "@/lib/db";
import { formatKstDate, formatKstTime, getKstToday } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";
import RecordsClient from "./records-client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PAGE_SIZE = 100;
const JUST_NOW = 60 * 1000;

type Params = Record<string, string | string[] | undefined>;
const text = (value: Params[string]) => (typeof value === "string" ? value.trim() : "");

export default async function AdminRecordsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const thisYear = String(getKstToday().year);
  const year = /^\d{4}$/.test(text(params.year)) ? text(params.year) : thisYear;
  const name = text(params.name).slice(0, 50);
  const filter = {
    year,
    // 이름에 든 특수문자가 검색식으로 쓰이지 않게 한다
    ...(name && { name: { $regex: name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") } }),
  };

  await dbConnect();
  const [recordYears, total] = await Promise.all([
    ReadingRecord.distinct("year"),
    ReadingRecord.countDocuments(filter),
  ]);
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(Number(text(params.page))) || 1), lastPage);
  const offset = (page - 1) * PAGE_SIZE;
  const records = await ReadingRecord.find(filter)
    .sort({ recordedAt: -1, _id: -1 })
    .skip(offset)
    .limit(PAGE_SIZE)
    .lean();

  const now = new Date();
  const rows = records.map((record, i) => ({
    id: String(record._id),
    no: total - offset - i,
    date: formatKstDate(record.recordedAt),
    // 시트에서 옮긴 기록은 날짜만 있어 0시로 들어가 있다
    time: formatKstTime(record.recordedAt).replace(/^00:00:00$/, ""),
    isNew: now.getTime() - record.recordedAt.getTime() < JUST_NOW,
    name: record.name,
    daycount: record.daycount,
    myMessage: record.myMessage ?? "",
    pray: record.pray ?? "",
    prayForUser: record.prayForUser ?? "",
  }));

  const hrefOf = (next: { year?: string; page?: number }) =>
    `/admin/records?${new URLSearchParams({
      year: next.year ?? year,
      ...(name && { name }),
      page: String(next.page ?? 1),
    })}`;
  const pageLink = "inline-flex min-h-11 items-center rounded bg-gray-100 px-4 text-sm font-medium hover:bg-gray-200";

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">실시간 기록</h1>
      <div className="my-4 flex flex-wrap items-center gap-2">
        {[...new Set([...recordYears, thisYear])].sort().map((y) => (
          <Link
            key={y}
            href={hrefOf({ year: y })}
            aria-current={y === year ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded px-4 text-sm font-medium ${
              y === year ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {y}년
          </Link>
        ))}
        <form action="/admin/records" className="flex gap-2">
          <input type="hidden" name="year" value={year} />
          <input
            key={name}
            name="name"
            defaultValue={name}
            aria-label="이름 검색"
            placeholder="이름 검색"
            className="min-h-11 w-40 rounded border border-gray-400 px-3 text-base"
          />
          <button className="min-h-11 rounded bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700">
            찾기
          </button>
        </form>
      </div>

      <RecordsClient rows={rows} total={total} checkedAt={formatKstTime(now)} />

      <nav className="mt-4 flex items-center justify-center gap-4" aria-label="쪽 이동">
        {page > 1 && <Link href={hrefOf({ page: page - 1 })} className={pageLink}>이전</Link>}
        <span className="text-sm text-gray-600">{page} / {lastPage}쪽</span>
        {page < lastPage && <Link href={hrefOf({ page: page + 1 })} className={pageLink}>다음</Link>}
      </nav>
    </div>
  );
}
