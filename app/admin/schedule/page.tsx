
import { Suspense } from 'react';
import { requireAdmin } from '@/lib/server/adminAuth';
import ScheduleClient from './schedule-client';

export const dynamic = 'force-dynamic'; // 미리 만들어 두지 않고 열 때마다 그린다

// 일정 편집 화면. 관리자인지 먼저 확인한다
export default async function SchedulePage() {
    await requireAdmin();
    return (
        // ScheduleClient가 주소의 ?year=를 읽어서 Suspense로 감싼다
        <Suspense fallback={<div>Loading...</div>}>
            <ScheduleClient />
        </Suspense>
    );
}
