import { useSchedules } from "@/hooks/useSchedules";
import { findCatchUp, kstDateKey } from "@/lib/planDays";
import useStore from "@/hooks/useStore";
import useUserInfo from "@/stores/userInfo";

// 올해 일정에서 밀린 날과 오늘 분량. 서버 기록을 받기 전에는 예전 기록으로 판단하지 않도록 null
export const useCatchUp = () => {
  const userName = useStore(useUserInfo, (state) => state.userName);
  const { completedIndexList, recordsLoaded } = useUserInfo();
  const todayKey = kstDateKey(new Date()); // 한국 시간 오늘 "2026-12-23"
  const { data: schedules } = useSchedules(todayKey.split("-")[0]); // 올해 일정
  if (!userName || !recordsLoaded || !schedules?.length) return null;
  return findCatchUp(schedules, completedIndexList, todayKey);
};

// 고른 본문을 열고 본문 자리로 내려간다. 화면이 바뀐 뒤에 스크롤한다
export const openPlanAndScroll = (open: () => void) => {
  open();
  // 0ms 뒤로 미루면 React가 새 본문을 그린 다음에 실행된다
  setTimeout(() => document.getElementById("verses")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
};
