"use client";

import { useState } from "react";
import Link from "next/link";
import { toComparableDate } from "@/lib/date";
import { groupByMonth, type MemberProgress, type ReadingDay } from "@/lib/progress";

interface AdminStatusClientProps {
  year: string;
  years: string[];
  days: ReadingDay[]; // 오늘까지 읽는 날
  members: MemberProgress[]; // 많이 읽은 순
}

// 정렬 방법과 화면에 보일 이름
const SORTS = {
  most: "많이 읽은 순",
  recent: "최근 기록한 순",
  name: "이름순",
};

// 달 칸 색: 다 읽음 파랑, 하나도 안 읽음 회색, 그 사이 노랑
const cellColor = (read: number, total: number) => {
  if (read === total) return "bg-blue-100 text-blue-900";
  return read === 0 ? "bg-gray-200 text-gray-700" : "bg-amber-200 text-amber-950";
};

// 진행 현황 표: 사람마다 달별 읽은 날 수. 줄을 누르면 빠진 날이 펼쳐진다
export default function AdminStatusClient({ year, years, days, members }: AdminStatusClientProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("most");

  const months = groupByMonth(days); // 달마다 읽는 날의 위치
  // 이름 검색(대소문자 무시). 'most'는 서버가 이미 그 순서로 준다
  const shown = members.filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase()));
  if (sort === "recent") shown.sort((a, b) => toComparableDate(b.lastActive) - toComparableDate(a.lastActive));
  if (sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name, "ko"));

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-800">진행 현황</h1>
      <p className="mt-1 text-gray-700">
        {year}년 읽는 날 {days.length}일 중 며칠을 읽었는지 봅니다. 이름을 누르면 빠진 날이 나옵니다.
      </p>

      <div className="my-4 flex flex-wrap items-center gap-2">
        {years.map((y) => (
          <Link
            key={y}
            href={`/admin/status?year=${y}`}
            aria-current={y === year ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded px-4 text-sm font-medium ${
              y === year ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {y}년
          </Link>
        ))}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="이름 검색"
          placeholder="이름 검색"
          className="min-h-11 w-40 rounded border border-gray-400 px-3 text-base"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}
          aria-label="정렬"
          className="min-h-11 rounded border border-gray-400 bg-white px-3 text-base"
        >
          {Object.entries(SORTS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <p className="mb-2 text-sm text-gray-600">{shown.length}명 · 칸의 숫자는 그 달에 읽은 날 수입니다. 파랑은 다 읽은 달, 노랑은 빠진 날이 있는 달, 회색은 하루도 안 읽은 달입니다.</p>

      <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {shown.map(({ name, completedDays, lastActive }) => {
          const done = new Set(completedDays);
          // 달마다 안 읽은 날. 빠진 날이 있는 달만 남긴다
          const missed = months
            .map(({ month, indexes }) => ({ month, left: indexes.filter((i) => !done.has(i)) }))
            .filter(({ left }) => left.length > 0);

          return (
            <li key={name}>
              {/* details/summary: 누르면 펼쳐지는 기본 HTML. 스크립트 없이 열고 닫힌다 */}
              <details>
                <summary className="grid cursor-pointer list-none gap-x-6 gap-y-2 px-4 py-3 hover:bg-gray-50 md:grid-cols-[14rem_1fr] md:items-center">
                  <span className="flex items-center justify-between gap-3">
                    <span>
                      <span className="font-medium text-gray-900">{name}</span>
                      <span className="block text-sm text-gray-600">마지막 {lastActive}</span>
                    </span>
                    <span className="whitespace-nowrap text-right">
                      <span className="font-bold text-gray-900">
                        {days.length ? Math.floor((completedDays.length / days.length) * 100) : 0}%
                      </span>
                      <span className="block text-sm text-gray-600">{completedDays.length}일</span>
                    </span>
                  </span>
                  <span className="grid grid-cols-6 gap-0.5 md:grid-cols-12">
                    {months.map(({ month, indexes }) => {
                      const read = indexes.filter((i) => done.has(i)).length;
                      return (
                        <span key={month} className="text-center text-xs text-gray-600">
                          {month}월
                          <span className={`block rounded py-1 text-sm font-medium ${cellColor(read, indexes.length)}`}>{read}</span>
                        </span>
                      );
                    })}
                  </span>
                </summary>
                <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-gray-700">
                  {missed.length === 0 ? (
                    <p>빠진 날이 없습니다.</p>
                  ) : (
                    <>
                      <p className="font-medium text-gray-900">빠진 날 {days.length - completedDays.length}일</p>
                      <ul className="mt-1 leading-7">
                        {missed.map(({ month, left }) => (
                          // "3월 4, 11, 18일": 날짜에서 '일'만 뽑아 잇는다
                          <li key={month}>{month}월 {left.map((i) => days[i].date.split("-")[2]).join(", ")}일</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <Link
                    href={`/admin/records?${new URLSearchParams({ year, name })}`}
                    className="inline-flex min-h-11 items-center font-medium text-blue-700 underline"
                  >
                    남긴 기록 보기
                  </Link>
                  <Link
                    href={`/admin/words?${new URLSearchParams({ year, name })}`}
                    className="ml-4 inline-flex min-h-11 items-center font-medium text-blue-700 underline"
                  >
                    말씀 모아보기 인쇄
                  </Link>
                </div>
              </details>
            </li>
          );
        })}
        {shown.length === 0 && <li className="p-4 text-gray-600">해당하는 사람이 없습니다.</li>}
      </ul>
    </div>
  );
}
