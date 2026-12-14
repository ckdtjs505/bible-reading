import { formatKstDate } from '@/lib/readingRecord';

// 한국 시간(UTC+9) 기준 오늘
export const getKstToday = () => {
    const [year, month, day] = formatKstDate(new Date()).split('. ').map(Number);
    return { year, month, day };
};
