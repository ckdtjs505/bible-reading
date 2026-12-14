"use client";

import { useState } from "react";
import Link from "next/link";
import type { MemberProgress, ReadingDay } from "@/lib/readingProgress";

interface AdminStatusClientProps {
    year: string;
    years: string[];
    days: ReadingDay[];
    members: MemberProgress[];
    totalRecords: number;
    todayCount: number;
}

export default function AdminStatusClient({ year, years, days, members, totalRecords, todayCount }: AdminStatusClientProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [showAllDays, setShowAllDays] = useState(false);

    // 유저 필터링
    const filteredUsers = members.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // 기본은 첫 30일, 전체 보기면 그 해 모든 읽는 날
    const maxDay = days.length;
    const displayDays = showAllDays ? days : days.slice(0, 30);

    return (
        <div className="p-4 max-w-full overflow-hidden">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">📊 진행 현황표</h1>
                    <p className="text-sm text-gray-500">각 멤버별 일차별 진행 여부를 확인합니다.</p>
                </div>
                <div className="flex gap-4">
                    <Link href="/admin" className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-medium">
                        대시보드로 돌아가기
                    </Link>
                </div>
            </div>

            <nav className="flex flex-wrap gap-2 mb-4" aria-label="연도">
                {years.map((y) => (
                    <Link
                        key={y}
                        href={`/admin/status?year=${y}`}
                        aria-current={y === year ? "page" : undefined}
                        className={`px-4 py-2 rounded text-sm font-medium ${y === year ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                    >
                        {y}년
                    </Link>
                ))}
            </nav>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {[
                    ["전체 기록", `${totalRecords.toLocaleString()}건`],
                    ["기록한 멤버", `${members.length.toLocaleString()}명`],
                    ["읽는 날", `${maxDay}일`],
                    ["오늘 기록한 사람", `${todayCount}명`],
                ].map(([label, value]) => (
                    <div key={label} className="bg-white rounded-lg border border-gray-200 p-4">
                        <dt className="text-sm text-gray-600">{label}</dt>
                        <dd className="text-2xl font-bold text-gray-900">{value}</dd>
                    </div>
                ))}
            </dl>

            <div className="bg-white rounded-xl shadow border border-gray-200 p-4">
                {/* Controls */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
                    <input
                        type="text"
                        placeholder="이름 검색..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={showAllDays}
                                onChange={(e) => setShowAllDays(e.target.checked)}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            전체 기간 보기 ({maxDay}일)
                        </label>
                    </div>
                </div>

                {/* Status Table */}
                <div className="overflow-auto pb-2 max-h-[calc(100vh-250px)] border border-gray-200 rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200 border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="sticky left-0 top-0 z-30 bg-gray-50 px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-32 border-r border-b border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                    이름 ({filteredUsers.length})
                                </th>
                                <th scope="col" className="sticky top-0 z-20 px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider bg-yellow-50 border-b border-gray-200 min-w-[60px]">
                                    참여율
                                </th>
                                {displayDays.map(({ date, daycount }) => (
                                    <th key={date} scope="col" className="sticky top-0 z-20 px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50 border-b border-gray-200 min-w-[40px]">
                                        {date.split("-").slice(1).join("/")}
                                        <div className="whitespace-nowrap text-[10px] text-gray-500">{daycount}일차</div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredUsers.map((user) => {
                                // 참여율 계산 (소수점 둘째자리까지)
                                const rateStr = (maxDay ? (user.completedDays.length / maxDay) * 100 : 0).toFixed(2);
                                const rateNum = Number(rateStr);

                                return (
                                    <tr key={user.name} className="hover:bg-gray-50">
                                        <td className="sticky left-0 z-10 bg-white px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                            {user.name}
                                            <div className="text-[10px] font-normal text-gray-500">마지막 {user.lastActive}</div>
                                        </td>
                                        <td className="px-3 py-3 whitespace-nowrap text-center text-xs text-gray-600 bg-yellow-50/50">
                                            <span className={`font-bold ${rateNum >= 80 ? 'text-green-600' : rateNum >= 50 ? 'text-orange-500' : 'text-red-500'}`}>
                                                {rateStr}%
                                            </span>
                                            <div className="text-[10px] text-gray-400">
                                                {user.completedDays.length}/{maxDay}
                                            </div>
                                        </td>
                                        {displayDays.map(({ date }, day) => {
                                            const isCompleted = user.completedDays.includes(day);
                                            return (
                                                <td key={date} className="px-2 py-3 whitespace-nowrap text-center text-sm border-l border-dotted border-gray-100">
                                                    {isCompleted ? (
                                                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100 text-green-600 font-bold text-xs">
                                                            ✓
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-200 text-xs">·</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {filteredUsers.length === 0 && (
                    <div className="text-center py-10 text-gray-500 text-sm">
                        검색 결과가 없습니다.
                    </div>
                )}
            </div>
        </div>
    );
}
