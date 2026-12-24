'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { toDateKey } from '@/lib/date';
import type { ScheduleItem } from '@/type/biblePlan';

// 표 한 줄. 해는 주소로 정하고, _id는 저장할 때 서버가 새로 만든다
type PlanItem = Omit<ScheduleItem, '_id' | 'year'>;

// 표의 칸 순서
const COLUMNS: { key: keyof PlanItem; label: string; minWidth: string; placeholder?: string }[] = [
    { key: 'index', label: 'Index', minWidth: 'min-w-[60px]' },
    { key: 'daycount', label: 'DayCnt', minWidth: 'min-w-[60px]' },
    { key: 'date', label: 'Date', minWidth: 'min-w-[100px]', placeholder: 'YYYY-M-D' },
    { key: 'lang', label: 'Lang', minWidth: 'min-w-[60px]' },
    { key: 'book', label: 'Book', minWidth: 'min-w-[80px]' },
    { key: 'start', label: 'Start', minWidth: 'min-w-[60px]' },
    { key: 'end', label: 'End', minWidth: 'min-w-[60px]' },
    { key: 'img', label: 'Image URL', minWidth: 'min-w-[150px]' },
    { key: 'videoId', label: 'Video ID', minWidth: 'min-w-[100px]' },
];
const TH = 'px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';

// 일정 편집 표: 그해 일정을 불러와 칸마다 고치고, '저장하기'로 한꺼번에 보낸다
export default function ScheduleClient() {
    const searchParams = useSearchParams();
    const year = searchParams?.get('year') || String(new Date().getFullYear()); // ?year= 가 없으면 올해

    const [schedule, setSchedule] = useState<PlanItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');

    type SortConfig = {
        key: keyof PlanItem;
        direction: 'asc' | 'desc';
    };
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'index', direction: 'asc' });

    // 해가 바뀔 때마다 그해 일정을 불러온다
    useEffect(() => {
        setIsLoading(true);
        fetch(`/api/admin/schedule?year=${year}`)
            .then((res) => {
                // 로그인이 풀렸으면 빈 표를 보여 주지 말고 다시 로그인하게 한다
                if (res.status === 401) window.location.href = '/admin/login';
                return res.json();
            })
            .then((data) => {
                setSchedule(Array.isArray(data) ? data : []);
                setIsLoading(false);
            })
            .catch((err) => {
                console.error(err);
                setMessage('Failed to load schedule');
                setIsLoading(false);
            });
    }, [year]);

    // 머리칸을 누르면 그 칸으로 정렬. 같은 칸을 또 누르면 거꾸로
    const handleSort = (key: keyof PlanItem) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const sortedSchedule = [...schedule].sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        // index와 daycount는 글자로 들어 있어 숫자로 바꿔 비교한다("10"이 "9" 뒤에 오게)
        if (sortConfig.key === 'index' || sortConfig.key === 'daycount') {
            return sortConfig.direction === 'asc'
                ? Number(aValue) - Number(bValue)
                : Number(bValue) - Number(aValue);
        }

        // 나머지 칸은 글자 순서
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });

    // 맨 끝에 한 줄 더한다. 번호는 하나씩 늘리고, 책과 영상은 마지막 줄을 따라간다
    const handleAddRow = () => {
        const maxOf = (key: 'index' | 'daycount') => Math.max(0, ...schedule.map((item) => Number(item[key]) || 0));
        const maxIndex = maxOf('index');

        // 번호가 가장 큰 줄(마지막 줄). 책, 날짜, 영상을 여기서 따온다
        const lastItem = schedule.find((item) => Number(item.index) === maxIndex);

        // 마지막 줄 날짜가 있으면 그다음 날로
        let newDate = "";
        if (lastItem && lastItem.date) {
            const dateObj = new Date(lastItem.date);
            dateObj.setDate(dateObj.getDate() + 1);
            newDate = toDateKey(dateObj);
        }

        setSchedule([
            ...schedule,
            {
                index: String(maxIndex + 1),
                daycount: String(maxOf('daycount') + 1),
                date: newDate,
                lang: "kor", // 기본값
                book: lastItem ? lastItem.book : "창세기",
                start: "",
                end: "",
                img: "", // 요약 그림은 따로 넣는다
                videoId: lastItem ? lastItem.videoId : ""
            }
        ]);
    };

    // 화면에서만 지운다. '저장하기'를 눌러야 DB에 반영된다
    const handleRemoveRow = (index: string) => {
        if (confirm('정말 삭제하시겠습니까?')) {
            setSchedule(schedule.filter((item) => item.index !== index));
        }
    };

    // index가 같은 줄의 한 칸만 바꾼다
    const handleChange = (index: string, field: keyof PlanItem, value: string) => {
        setSchedule(
            schedule.map((item) =>
                item.index === index ? { ...item, [field]: value } : item
            )
        );
    };

    // 표 전체를 보낸다. 서버는 그해 일정을 통째로 이것으로 바꾼다
    const handleSave = async () => {
        setIsSaving(true);
        setMessage('');
        try {
            const res = await fetch('/api/admin/schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ year, data: schedule }),
            });

            if (res.ok) {
                setMessage('저장되었습니다.');
                setTimeout(() => setMessage(''), 3000);
            } else {
                const errorData = await res.json();
                setMessage('저장 실패: ' + (errorData.message || '알 수 없는 오류'));
            }
        } catch (err) {
            console.error(err);
            setMessage('오류가 발생했습니다.');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) return <div className="p-4">Loading...</div>;

    return (
        <div className="w-full">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                <h1 className="text-2xl font-bold">{year} 함온성 일정 관리</h1>
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 disabled:bg-blue-300"
                >
                    {isSaving ? '저장 중...' : '저장하기'}
                </button>
            </div>

            {message && (
                <div className={`mb-4 p-2 rounded ${message.includes('실패') || message.includes('오류') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {message}
                </div>
            )}

            <div className="bg-white rounded shadow overflow-x-auto w-full">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {COLUMNS.map(({ key, label, minWidth }) => (
                                <th key={key} onClick={() => handleSort(key)} className={`${TH} ${minWidth} cursor-pointer hover:bg-gray-100`}>
                                    {label} {sortConfig.key === key && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                            ))}
                            <th className={`${TH} min-w-[60px]`}>Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {sortedSchedule.map((item) => (
                            <tr key={item.index}>
                                {COLUMNS.map(({ key, placeholder }) => (
                                    <td key={key} className="px-2 py-2">
                                        <input
                                            type="text"
                                            value={item[key]}
                                            onChange={(e) => handleChange(item.index, key, e.target.value)}
                                            className="border border-gray-300 rounded px-1 py-1 w-full text-sm"
                                            placeholder={placeholder}
                                        />
                                    </td>
                                ))}
                                <td className="px-2 py-2 text-center">
                                    <button
                                        onClick={() => handleRemoveRow(item.index)}
                                        className="text-red-600 hover:text-red-900 text-sm whitespace-nowrap"
                                    >
                                        삭제
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {schedule.length === 0 && (
                    <div className="p-4 text-center text-gray-500">
                        일정이 없습니다.
                    </div>
                )}

                <div className="p-4 border-t bg-gray-50">
                    <button
                        onClick={handleAddRow}
                        className="text-blue-600 hover:text-blue-800 font-medium flex items-center"
                    >
                        <span className="text-xl mr-1">+</span> 일정 추가
                    </button>
                </div>
            </div>
        </div>
    );
}
