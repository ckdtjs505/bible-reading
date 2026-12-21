"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { parseRoster } from "@/lib/groups";
import { saveRoster } from "./actions";

export default function GroupsClient({ year, initialText }: { year: string; initialText: string }) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [isSaving, startTransition] = useTransition();
  const { rows, errors } = parseRoster(text);

  const save = () => {
    if (!confirm(`${year}년 조 명단을 ${rows.length}명으로 바꿀까요?`)) return;
    startTransition(async () => {
      const saved = await saveRoster(year, text);
      setResult(saved);
      if (saved.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <label htmlFor="roster" className="sr-only">
        조 명단
      </label>
      <textarea
        id="roster"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
        }}
        rows={12}
        placeholder={"홍길동\t1조\n김철수\t1조\n이영희\t2조"}
        className="block w-full rounded-lg border border-gray-300 p-3 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={isSaving || rows.length === 0 || errors.length > 0}
          className="min-h-11 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? "저장하는 중…" : "명단 저장"}
        </button>
        <span className="text-sm text-gray-600">{rows.length}명 읽음</span>
      </div>
      {errors.length > 0 && (
        <p role="alert" className="whitespace-pre-wrap text-sm text-red-700">
          이름과 조가 둘 다 있어야 합니다.{"\n"}
          {errors.slice(0, 10).join("\n")}
        </p>
      )}
      {result && (
        <p role="status" className={`whitespace-pre-wrap text-sm ${result.ok ? "text-green-700" : "text-red-700"}`}>
          {result.message}
        </p>
      )}
    </div>
  );
}
