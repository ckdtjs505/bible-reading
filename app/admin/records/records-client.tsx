"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteRecord } from "./actions";

const REFRESH_MS = 10_000;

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
const CELL = "border-b border-r border-gray-300 px-3 py-2 align-top";

export default function RecordsClient({ rows, total, checkedAt }: { rows: Row[]; total: number; checkedAt: string }) {
  const router = useRouter();
  const [isWide, setIsWide] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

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

  // 화면을 보고 있을 때만 새 기록을 확인한다
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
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
      <div className="max-h-[70vh] overflow-auto border border-gray-300 bg-white" tabIndex={0} role="region" aria-label="기록 표">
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
                <td className={`${CELL} text-center`}>
                  <button
                    type="button"
                    onClick={() => remove(row)}
                    disabled={deletingId === row.id}
                    aria-label={`${row.name} ${row.daycount}일차 기록 삭제`}
                    className="min-h-11 whitespace-nowrap rounded px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === row.id ? "지우는 중" : "삭제"}
                  </button>
                </td>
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
