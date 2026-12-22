"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteRecord } from "./actions";

const REFRESH_MS = 10_000; // 10초마다 새 기록을 확인한다

// 표 한 줄(서버 page.tsx가 만들어 준다)
type Row = {
  id: string;
  no: number;
  date: string;
  time: string;
  isNew: boolean;
  name: string;
  daycount: string;
  myMessage: string;
  pray: string;
  prayForUser: string;
};

const HEADERS = ["번호", "기록한 때", "이름", "일차", "말씀", "한줄기도", "앞사람을 위한 기도", "삭제"];
// 표 칸 공통 모양
const CELL = "border-b border-r border-gray-300 px-3 py-2 align-top";

// 기록 목록: 휴대폰은 카드, 넓은 화면은 표. 줄마다 삭제 버튼이 있다
export default function RecordsClient({ rows, total, checkedAt }: { rows: Row[]; total: number; checkedAt: string }) {
  const router = useRouter();
  const [isWide, setIsWide] = useState(false); // '글 전체 보기'. 끄면 칸마다 두 줄까지만
  const [deletingId, setDeletingId] = useState<string | null>(null); // 지우는 중인 기록
  const [, startTransition] = useTransition();

  // 한 번 더 묻고 지운 뒤 목록을 새로 읽는다
  const remove = (row: Row) => {
    if (!confirm(`${row.name}님의 ${row.daycount}일차 기록을 지울까요? 되돌릴 수 없습니다.`)) return;
    setDeletingId(row.id);
    startTransition(async () => {
      const result = await deleteRecord(row.id);
      if (!result.ok) alert(result.message);
      router.refresh();
      setDeletingId(null);
    });
  };

  const deleteButton = (row: Row) => (
    <button
      type="button"
      onClick={() => remove(row)}
      disabled={deletingId === row.id}
      aria-label={`${row.name} ${row.daycount}일차 기록 삭제`}
      className="min-h-11 whitespace-nowrap rounded px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
    >
      {deletingId === row.id ? "지우는 중" : "삭제"}
    </button>
  );

  // 화면을 보고 있을 때만 새 기록을 확인한다
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh); // 다른 탭에 있다 돌아오면 바로 확인
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-sm text-gray-600">
          <strong className="text-base text-gray-900">{total.toLocaleString()}건</strong> · {REFRESH_MS / 1000}초마다
          새로 확인 · 마지막 확인 {checkedAt}
        </p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isWide}
            onChange={(e) => setIsWide(e.target.checked)}
            className="size-5 accent-blue-600"
          />
          글 전체 보기
        </label>
      </div>
      {/* 휴대폰에서는 넓은 표 대신 기록마다 카드로 보여준다 */}
      <ul className="divide-y divide-gray-300 border border-gray-300 bg-white md:hidden">
        {rows.map((row) => (
          <li key={row.id} className={`px-4 py-3 ${row.isNew ? "bg-[#cbf1f5]" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <p>
                <strong className="text-gray-900">{row.name}</strong>
                <span className="text-gray-700"> · {row.daycount}일차</span>
                <span className="block text-sm tabular-nums text-gray-600">
                  {row.date} {row.time}
                  {row.isNew && <strong className="ml-2 text-gray-900">방금</strong>}
                </span>
              </p>
              {deleteButton(row)}
            </div>
            <dl className="mt-1 space-y-1 text-sm">
              {([["말씀", row.myMessage], ["한줄기도", row.pray], ["앞사람을 위한 기도", row.prayForUser]] as const)
                .filter(([, value]) => value) // 빈 칸은 빼고
                .map(([label, value]) => (
                  <div key={label}>
                    <dt className="font-medium text-gray-600">{label}</dt>
                    <dd className={`whitespace-pre-line text-gray-900 ${isWide ? "" : "line-clamp-2"}`}>{value}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
        {rows.length === 0 && <li className="p-8 text-center text-gray-600">기록이 없습니다.</li>}
      </ul>
      {/* 넓은 화면의 표. 표 안에서 스크롤하고 머리줄은 위에 붙어 있다. tabIndex: 키보드로도 스크롤 */}
      <div className="hidden max-h-[70vh] overflow-auto border md:block border-gray-300 bg-white" tabIndex={0} role="region" aria-label="기록 표">
        <table className="w-full min-w-[60rem] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {HEADERS.map((header) => (
                <th key={header} scope="col" className={`${CELL} sticky top-0 z-10 whitespace-nowrap bg-gray-100 text-left font-bold`}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.isNew ? "bg-[#cbf1f5]" : "hover:bg-gray-50"}>
                <td className={`${CELL} text-right tabular-nums text-gray-500`}>{row.no}</td>
                <td className={`${CELL} whitespace-nowrap tabular-nums`}>
                  {row.date} {row.time}
                  {row.isNew && <strong className="ml-2">방금</strong>}
                </td>
                <td className={`${CELL} whitespace-nowrap font-bold`}>{row.name}</td>
                <td className={`${CELL} whitespace-nowrap text-right tabular-nums`}>{row.daycount}일차</td>
                {[row.myMessage, row.pray, row.prayForUser].map((value, i) => (
                  <td key={i} className={CELL}>
                    <div className={`min-w-40 whitespace-pre-line ${isWide ? "" : "line-clamp-2"}`}>{value}</div>
                  </td>
                ))}
                <td className={`${CELL} text-center`}>{deleteButton(row)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={HEADERS.length} className="p-8 text-center text-gray-600">기록이 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
