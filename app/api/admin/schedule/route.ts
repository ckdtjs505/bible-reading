
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin, ADMIN_COOKIE } from '@/lib/server/adminAuth';
import { getKstToday } from '@/lib/date';
import dbConnect from '@/lib/server/db';
import Schedule from '@/models/Schedule';

// 관리자 토큰이 없거나 맞지 않을 때의 응답
const unauthorized = () =>
    NextResponse.json({ success: false, message: '다시 로그인해 주세요.' }, { status: 401 });

// 관리자 일정 편집 화면이 그해 일정을 읽는다
export async function GET(request: NextRequest) {
    try {
        // 쿠키의 토큰을 DB와 맞춰 본다
        if (!(await isAdmin(request.cookies.get(ADMIN_COOKIE)?.value))) return unauthorized();
        await dbConnect();
        const { searchParams } = new URL(request.url);

        const year = searchParams.get('year') || String(getKstToday().year); // 해를 안 주면 올해

        const schedules = await Schedule.find({ year }).sort({ index: 1 }).lean();

        return NextResponse.json(schedules);

    } catch (error) {
        console.error('Error reading schedule:', error);
        return NextResponse.json([], { status: 500 });
    }
}

// 그해 일정을 통째로 저장한다
export async function POST(request: NextRequest) {
    try {
        if (!(await isAdmin(request.cookies.get(ADMIN_COOKIE)?.value))) return unauthorized();
        await dbConnect();
        const body = await request.json();
        const { year, data } = body; // data: 그해 일정 줄 전체

        if (!year || !/^\d{4}$/.test(year)) {
            return NextResponse.json({ success: false, message: 'Invalid or missing year' }, { status: 400 });
        }

        // 일정은 배열이어야 한다
        if (!Array.isArray(data)) {
            return NextResponse.json({ success: false, message: 'Invalid data format' }, { status: 400 });
        }

        // 화면이 그해 일정 전체를 보내므로, 그해 것을 모두 지우고 새로 넣는다(파일을 덮어쓰는 것과 같다).
        // 트랜잭션이 아니라서 지우고 넣는 사이 잠깐 일정이 비어 보일 수 있다(/api/schedule은 빈 결과를 캐시하지 않는다)
        await Schedule.deleteMany({ year });

        // 줄마다 해를 다시 박아 둔다
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const docs = data.map((item: any) => ({
            ...item,
            year
        }));

        await Schedule.insertMany(docs);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Failed to save plan:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to save plan' },
            { status: 500 }
        );
    }
}
