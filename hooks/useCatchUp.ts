import { useReadRecords } from "@/hooks/useReadRecords";
import { useSchedules } from "@/hooks/useSchedules";
import { toKstDateKey } from "@/lib/date";
import { findCatchUp } from "@/lib/dailyPlan";

// 올해 일정에서 밀린 날과 오늘 분량. 서버 기록을 받기 전이면 null
export const useCatchUp = () => {
  const { readKeys, isLoaded } = useReadRecords();
  const todayKey = toKstDateKey(new Date()); // 한국 시간 오늘 "2026-12-23"
  const { data: schedules } = useSchedules(todayKey.split("-")[0]); // 올해 일정
  if (!isLoaded || !schedules?.length) return null;
  return findCatchUp(schedules, readKeys, todayKey);
};

// 고른 본문을 열고 본문 자리로 내려간다. 화면이 바뀐 뒤에 스크롤한다
export const openPlanAndScroll = (open: () => void) => {
  open();
  // 0ms 뒤로 미루면 React가 새 본문을 그린 다음에 실행된다
  setTimeout(() => document.getElementById("verses")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
};
