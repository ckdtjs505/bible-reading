import { requireAdmin } from "@/lib/adminAuth";
import dbConnect from "@/lib/db";
import { dateNum } from "@/lib/planDays";
import { buildProgress } from "@/lib/readingProgress";
import { formatKstDate, getKstToday } from "@/lib/readingRecord";
import ReadingRecord from "@/models/ReadingRecord";
import Schedule from "@/models/Schedule";
import AdminStatusClient from "./status-client";

// 최신성을 보장하기 위해 상태 페이지 캐싱 비활성화
export const dynamic = 'force-dynamic';
// 한 해 기록을 모두 읽어 기본 제한(10초)을 넘을 수 있다
export const maxDuration = 60;

export default async function AdminStatusPage({
    searchParams,
}: {
    searchParams: Promise<{ year?: string | string[] }>;
}) {
    await requireAdmin();
    const { year: yearParam } = await searchParams;
    const thisYear = String(getKstToday().year);
    const year = typeof yearParam === 'string' && /^\d{4}$/.test(yearParam) ? yearParam : thisYear;

    await dbConnect();
    const [recordYears, schedules, records] = await Promise.all([
        ReadingRecord.distinct('year'),
        Schedule.find({ year }).select('index date daycount start').lean(),
        ReadingRecord.find({ year }).select('name index recordedAt').lean(),
    ]);
    // 함온성데이처럼 읽을 본문이 없는 날은 참여율에서 뺀다
    const readings = schedules.filter(({ start }) => Number(start) > 0);
    const { days, members } = buildProgress(readings, records, formatKstDate);

    // 아직 오지 않은 날은 안 읽은 날로 세지 않는다
    const todayKey = dateNum(formatKstDate(new Date()));
    const pastDays = days.filter(({ date }) => dateNum(date) <= todayKey);

    return (
        <AdminStatusClient
            key={year}
            year={year}
            years={[...new Set([...recordYears, thisYear])].sort()}
            days={pastDays}
            members={members.map((member) => ({
                ...member,
                completedDays: member.completedDays.filter((day) => day < pastDays.length),
            }))}
        />
    );
}
