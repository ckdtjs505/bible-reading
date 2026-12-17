
import { Suspense } from 'react';
import { requireAdmin } from '@/lib/adminAuth';
import ScheduleContent from './content';

export const dynamic = 'force-dynamic';

export default async function SchedulePage() {
    await requireAdmin();
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ScheduleContent />
        </Suspense>
    );
}
