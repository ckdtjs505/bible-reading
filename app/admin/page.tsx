import Link from "next/link";
import dbConnect from "@/lib/db";
import { buildOverview, buildProgress, cleanBook, dateKey, formatRange } from "@/lib/readingProgress";
import { formatKstDate } from "@/lib/readingRecord";
import { getKstToday } from "@/lib/server-utils";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";

export const dynamic = "force-dynamic";
// 한 해 기록을 모두 읽어 기본 제한(10초)을 넘을 수 있다
export const maxDuration = 60;

// "2026-1-5" → "1월 5일 (월)"
const formatDay = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일 (${"일월화수목금토"[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]})`;
};

export default async function AdminDashboard() {
  const now = getKstToday();
  const year = String(now.year);
  const today = `${now.year}-${now.month}-${now.day}`;

  await dbConnect();
  const [schedules, records] = await Promise.all([
    // 연말에도 다음 읽는 날을 보여주려고 내년 일정까지 읽는다
    Schedule.find({ year: { $in: [year, String(now.year + 1)] } }).select("year index date daycount book start end").lean(),
    ReadingRecord.find({ year }).select("name index recordedAt").lean(),
  ]);
  // 함온성데이처럼 읽을 본문이 없는 날은 뺀다
  const readings = schedules
    .filter(({ start }) => Number(start) > 0)
    .sort((a, b) => Number(a.year) - Number(b.year) || Number(a.index) - Number(b.index));
  const { days, members } = buildProgress(readings.filter((r) => r.year === year), records, formatKstDate);
  const { recentDays, todayCount, waiting, readingCount, stopped, restingCount, perfectCount } = buildOverview(days, members, today);

  const passageOf = (date: string) =>
    readings
      .filter((r) => r.date === date)
      .map(({ book, start, end }) => `${cleanBook(book)} ${formatRange(start, end)}`)
      .join(", ");
  const next = readings.find(({ date }) => dateKey(date) > dateKey(today));
  const maxCount = Math.max(1, ...recentDays.map(({ count }) => count));

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-800">{formatDay(today)}</h1>

      <section className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
        {todayCount === null ? (
          <>
            <h2 className="text-lg font-bold text-gray-900">오늘은 읽는 날이 아닙니다</h2>
            <p className="mt-1 text-gray-700">
              {next ? `다음은 ${formatDay(next.date)} ${passageOf(next.date)}입니다.` : "등록된 다음 일정이 없습니다."}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-lg font-bold text-gray-900">오늘 {passageOf(today)}</h2>
            <p className="mt-1 text-3xl font-bold text-blue-700">{todayCount}명 읽음</p>
            {waiting.length > 0 && (
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer py-2 text-gray-700">
                  요즘 읽는 사람 중 아직 안 읽은 {waiting.length}명
                </summary>
                <p className="leading-7 text-gray-700">{waiting.join(", ")}</p>
              </details>
            )}
          </>
        )}
      </section>

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 md:grid-cols-4">
        {[
          ["요즘 읽는 사람", readingCount, "놓친 날 이틀 이하"],
          ["최근 멈춘 사람", stopped.length, "3~12일째 기록 없음"],
          ["오래 쉬는 사람", restingCount, "13일 넘게 기록 없음"],
          ["하루도 안 빠진 사람", perfectCount, "올해 어제까지 전부"],
        ].map(([label, count, hint]) => (
          <div key={label} className="bg-white p-4">
            <dt className="text-sm font-medium text-gray-700">{label}</dt>
            <dd className="text-2xl font-bold text-gray-900">{count}명</dd>
            <dd className="text-sm text-gray-600">{hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-bold text-gray-900">최근 읽은 사람 수</h2>
          <p className="text-sm text-gray-600">읽는 날 기준 최근 2주</p>
          <ol className="mt-3 space-y-3">
            {recentDays.map(({ date, count }) => (
              <li key={date}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-700">
                    <span className="font-medium text-gray-900">{formatDay(date)}</span> {passageOf(date)}
                  </span>
                  <span className="whitespace-nowrap font-bold text-gray-900">{count}명</span>
                </div>
                <div className="mt-1 h-2 rounded bg-gray-200">
                  <div className="h-2 rounded bg-blue-600" style={{ width: `${(count / maxCount) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
          {recentDays.length === 0 && <p className="text-gray-600">아직 읽은 날이 없습니다.</p>}
        </section>

        <section>
          <h2 className="text-lg font-bold text-gray-900">연락해 볼 사람</h2>
          <p className="text-sm text-gray-600">읽다가 최근 멈춘 사람(읽는 날 기준). 이름을 누르면 남긴 기록을 봅니다.</p>
          <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
            {stopped.map(({ name, missed, completedDays, lastActive }) => (
              <li key={name}>
                <Link
                  href={`/admin/records?${new URLSearchParams({ year, name })}`}
                  className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 hover:bg-gray-50"
                >
                  <span>
                    <span className="font-medium text-gray-900">{name}</span>
                    <span className="block text-sm text-gray-600">마지막 기록 {lastActive} · 올해 {completedDays.length}일 읽음</span>
                  </span>
                  <span className="whitespace-nowrap text-sm font-bold text-gray-900">{missed}일째</span>
                </Link>
              </li>
            ))}
            {stopped.length === 0 && <li className="p-4 text-gray-600">최근 멈춘 사람이 없습니다.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
