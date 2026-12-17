
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Schedule from '@/models/Schedule';

export async function GET(request: Request) {
    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const date = searchParams.get('date');
        const year = searchParams.get('year');
        const daycount = searchParams.get('daycount');

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const query: any = {};

        if (date) {
            query.date = date;
        }
        if (year) {
            query.year = year;
        }
        if (daycount) {
            query.daycount = daycount;
        }

        // Sort by year and index
        const schedules = await Schedule.find(query).sort({ year: 1, index: 1 }).lean();

        // DB를 기다리지 않게 Vercel이 복사본을 준다. 5분이 지나면 복사본을 먼저 주고 뒤에서 새로 받는다.
        // 관리자가 저장하는 순간(지우고 다시 넣기)의 빈 일정은 남기지 않는다
        return NextResponse.json(
            schedules,
            schedules.length > 0
                ? { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" } }
                : undefined,
        );

    } catch (error) {
        console.error('Error fetching schedule:', error);
        return NextResponse.json({ error: 'Failed to fetch schedule' }, { status: 500 });
    }
}
