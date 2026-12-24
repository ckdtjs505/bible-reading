
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/server/db';
import Schedule from '@/models/Schedule';

// 읽기 일정(?year=2026). 해를 빼면 모든 해. 누구나 볼 수 있다
export async function GET(request: Request) {
    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const year = searchParams.get('year');

        // 해, 분량 번호 순으로. index가 문자열이라 사전순이다(화면에서 날짜로 다시 정렬한다)
        const schedules = await Schedule.find(year ? { year } : {}).sort({ year: 1, index: 1 }).lean();

        // DB를 기다리지 않게 Vercel이 복사본을 준다. 5분이 지나면 복사본을 먼저 주고 뒤에서 새로 받는다.
        // 관리자가 저장하는 순간(지우고 다시 넣기)의 빈 일정은 남기지 않는다
        return NextResponse.json(
            schedules,
            schedules.length > 0
                ? { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" } }
                : undefined,
        );

    } catch (error) {
        console.error('Error fetching schedule:', error); // Vercel 로그에 남긴다
        return NextResponse.json({ error: 'Failed to fetch schedule' }, { status: 500 });
    }
}
