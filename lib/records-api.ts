import type { RecordInput } from "@/lib/readingRecord";

export const getReadIndexes = async (userName: string, year: string): Promise<string[]> => {
  const params = new URLSearchParams({ userName, year });
  const res = await fetch(`/api/records?${params}`);
  if (!res.ok) throw new Error("기록을 불러오지 못했습니다.");
  return (await res.json()).indexes;
};

export const saveRecord = async (record: RecordInput) => {
  const res = await fetch("/api/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
  if (!res.ok) throw new Error("기록을 저장하지 못했습니다.");
};
