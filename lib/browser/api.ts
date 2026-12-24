import type { RecordInput } from "@/lib/server/recordInput";
import type { SharedVerse } from "@/lib/footprints";
import type { GroupMate } from "@/lib/groups";

// 브라우저에서 서버 API를 부르는 함수 모음. 실패하면 부른 쪽이 알 수 있게 오류를 던진다

// 그해 내가 기록한 분량 번호 목록(달력의 읽음 표시)
export const fetchReadIndexes = async (userName: string, year: string): Promise<string[]> => {
  const params = new URLSearchParams({ userName, year });
  const res = await fetch(`/api/records?${params}`);
  if (!res.ok) throw new Error("기록을 불러오지 못했습니다.");
  return (await res.json()).indexes;
};

// 기록 하나를 저장한다. 같은 분량을 다시 보내면 새 글로 바꾸고, 비워 보낸 칸은 이전 글을 둔다
export const saveRecord = async (record: RecordInput) => {
  const res = await fetch("/api/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
  if (!res.ok) throw new Error("기록을 저장하지 못했습니다.");
};

// 모아보기 한 줄: 분량, 일차, 담은 날, 내 말씀 글
type MyWord = { year: string; index: string; daycount: string; date: string; myMessage: string };

// 모아보기와 본문(그날 하이라이트·발자국)이 같은 캐시(["myWords", 이름])를 함께 쓴다
export const fetchMyWords = async (userName: string): Promise<MyWord[]> => {
  const res = await fetch(`/api/mywords?userName=${encodeURIComponent(userName)}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "데이터를 불러오는 데 실패했습니다.");
  return json.data;
};

// 그날 분량의 절마다 담은 사람 수
export const fetchSharedVerses = async (year: string, index: string): Promise<SharedVerse[]> => {
  const res = await fetch(`/api/sharedVerse?${new URLSearchParams({ year, index })}`);
  if (!res.ok) throw new Error("함께 머문 말씀을 불러오지 못했습니다.");
  return (await res.json()).verses;
};

// 기록 완료 창의 "오늘 함온성 소식" 몇 문장. 이름과 기도 글은 보내지 않는다
export type BriefingResult = { text: string; top: { ref: string; content: string; count: number } | null };
export const fetchBriefing = async (input: { year: string; index: string; myMessage: string }): Promise<BriefingResult> => {
  const res = await fetch("/api/briefing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("오늘 소식을 불러오지 못했습니다.");
  return res.json();
};

// 오늘 기록한 사람 수
export const fetchTodayCount = async (): Promise<number> => {
  const res = await fetch("/api/todayCount");
  if (!res.ok) throw new Error("오늘 인원을 불러오지 못했습니다.");
  return (await res.json()).count;
};

// 받은 기도 하나
export type PrayerForMe = {
  id: string;
  from: string; // 기도를 쓴 사람
  year: string;
  daycount: string;
  date: string;
  at: number; // 쓴 시각(ms). 안 본 기도를 가릴 때 쓴다
  text: string;
};

// 다른 사람이 나를 위해 쓴 기도. 알림과 모아보기가 같은 캐시(["prayersForMe", 이름])를 쓴다
export const fetchPrayersForMe = async (userName: string): Promise<PrayerForMe[]> => {
  const res = await fetch(`/api/prayers?${new URLSearchParams({ userName })}`);
  if (!res.ok) throw new Error("기도를 불러오지 못했습니다.");
  return (await res.json()).prayers;
};

export type NameSuggestion = { name: string; sameGroup: boolean };

// 받는 사람 이름 자동완성. me를 주면 같은 조 사람이 먼저 온다
export const fetchNames = async (q: string, me: string): Promise<NameSuggestion[]> => {
  const res = await fetch(`/api/names?${new URLSearchParams({ q, me })}`);
  if (!res.ok) throw new Error("이름을 불러오지 못했습니다.");
  return (await res.json()).names;
};

// 내 조원과 각자 오늘 기록한 시각. 오늘 기록한 사람이 최근 순으로 앞에 온다
export const fetchGroupMates = async (me: string): Promise<GroupMate[]> => {
  const res = await fetch(`/api/names?${new URLSearchParams({ q: "", me })}`);
  if (!res.ok) throw new Error("조원을 불러오지 못했습니다.");
  return (await res.json()).mates;
};
