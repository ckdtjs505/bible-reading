import { Plan } from "@/type/biblePlan";
import { create } from "zustand";

interface PlansState {
  currentPlan: Plan | null;
  // '이어서 읽기'로 밀린 본문을 읽는 중인지. 기록 뒤 '다음 말씀 읽기'를 보여줄 때 쓴다
  isCatchingUp: boolean;
  // 달력 등에서 날을 고르면 이어 읽기는 끝난다
  setCurrentPlan: (plan: Plan | null) => void;
  startCatchUp: (plan: Plan) => void;
}

export const usePlans = create<PlansState>((set) => ({
  currentPlan: null,
  isCatchingUp: false,
  setCurrentPlan: (plan: Plan | null) => set({ currentPlan: plan, isCatchingUp: false }),
  startCatchUp: (plan: Plan) => set({ currentPlan: plan, isCatchingUp: true }),
}));
