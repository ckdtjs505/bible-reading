"use client";

import { usePlanStore } from "@/stores/planStore";

// 그날 분량 요약 그림. 관리자가 일정에 그림 주소(img)를 넣은 날만 보인다
const SummaryImg = () => {
  const { currentPlan } = usePlanStore();

  return (
    currentPlan?.img ? (
      <>
        {/* 바깥 주소 그림이라 next/image 대신 img를 쓴다 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={currentPlan.img} alt="오늘 읽을 분량 요약 그림" className="p-4 w-full"></img>
      </>
    ) : null
  );
};

export default SummaryImg;
