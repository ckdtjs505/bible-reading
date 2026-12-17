import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import dbConnect from "@/lib/db";
import { dateNum } from "@/lib/planDays";
import { cleanBook, formatRange } from "@/lib/planText";
import { buildOverview, buildProgress } from "@/lib/readingProgress";
import { formatKstDate, getKstToday } from "@/lib/readingRecord";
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
  await requireAdmin();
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
  const next = readings.find(({ date }) => dateNum(date) > dateNum(today));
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

      {/* 멤버가 어느 상태에 몇 명 있는지 한 줄 막대로 본다 */}
      <div className="mt-4 flex h-3 overflow-hidden rounded bg-gray-200" aria-hidden="true">
        {[
          [readingCount, "bg-blue-600"],
          [stopped.length, "bg-amber-500"],
          [restingCount, "bg-gray-400"],
        ].map(([count, color]) => (
          <div key={color} className={color as string} style={{ flexGrow: count as number }} />
        ))}
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 md:grid-cols-4">
        {[
          ["요즘 읽는 사람", readingCount, "놓친 날 이틀 이하", "bg-blue-600"],
          ["최근 멈춘 사람", stopped.length, "3~12일째 기록 없음", "bg-amber-500"],
          ["오래 쉬는 사람", restingCount, "13일 넘게 기록 없음", "bg-gray-400"],
          ["하루도 안 빠진 사람", perfectCount, "올해 어제까지 전부", ""],
        ].map(([label, count, hint, color]) => (
          <div key={label} className="bg-white p-4">
            <dt className="flex items-center gap-2 text-sm font-medium text-gray-700">
              {color && <span className={`h-2.5 w-2.5 rounded-sm ${color}`} aria-hidden="true" />}
              {label}
            </dt>
            <dd className="text-2xl font-bold text-gray-900">{count}명</dd>
            <dd className="text-sm text-gray-600">{hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-bold text-gray-900">최근 읽은 사람 수</h2>
          <p className="text-sm text-gray-600">읽는 날 기준 최근 2주</p>
          <ol className="mt-3 flex h-56 items-end gap-1">
            {[...recentDays].reverse().map(({ date, count }) => {
              const [, month, day] = date.split("-");
              return (
                <li
                  key={date}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDay(date)} ${passageOf(date)}`}
                  aria-label={`${formatDay(date)} ${passageOf(date)} ${count}명`}
                >
                  <span className="text-xs font-bold text-gray-900">{count}</span>
                  <div
                    className={`w-full rounded-t ${date === today ? "bg-blue-700" : "bg-blue-400"}`}
                    style={{ height: `${(count / maxCount) * 75}%`, minHeight: 2 }}
                  />
                  <span className="text-[11px] text-gray-600">
                    {month}/{day}
                  </span>
                </li>
              );
            })}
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
