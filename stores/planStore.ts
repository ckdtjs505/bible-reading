import { Plan } from "@/type/biblePlan";
import { create } from "zustand";

interface PlansState {
  // 오늘 분량을 아직 고르기 전이면 undefined, 읽을 말씀이 없는 날이면 null
  currentPlan: Plan | null | undefined;
  // '이어서 읽기'로 밀린 본문을 읽는 중인지. 기록 뒤 '다음 말씀 읽기'를 보여줄 때 쓴다
  isCatchingUp: boolean;
  // 달력 등에서 날을 고르면 이어 읽기는 끝난다
  setCurrentPlan: (plan: Plan | null) => void;
  startCatchUp: (plan: Plan) => void;
}

// 지금 화면에 연 날의 분량. 저장하지 않아 새로 열면 다시 오늘로 고른다
export const usePlanStore = create<PlansState>((set) => ({
  currentPlan: undefined,
  isCatchingUp: false,
  setCurrentPlan: (plan: Plan | null) => set({ currentPlan: plan, isCatchingUp: false }),
  startCatchUp: (plan: Plan) => set({ currentPlan: plan, isCatchingUp: true }),
}));
