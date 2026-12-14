"use client";

import { useEffect, useState } from "react";

// 다음 해 함온성 신청 버튼. 오른쪽 아래는 기록·맨 위로 버튼이 쓰므로 왼쪽 아래에 띄운다.
// 신청 기간(2026년 12월 27일, 한국 시간)이 지나거나, 닫기를 누르면 보이지 않는다.
const APPLY_URL = "https://forms.gle/RTy9nhxKaeNXu9bf7";
const APPLY_END = new Date("2026-12-28T00:00:00+09:00");
const CLOSED_KEY = "applyBanner2027Closed";

const ApplyBanner = () => {
  // 저장된 닫기 여부를 읽기 전에는 띄우지 않는다
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    setIsShown(new Date() < APPLY_END && !localStorage.getItem(CLOSED_KEY));
  }, []);

  if (!isShown) return null;

  const close = () => {
    localStorage.setItem(CLOSED_KEY, "1");
    setIsShown(false);
  };

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-30 flex items-center rounded-full bg-blue-600 text-white shadow-lg">
      <a
        href={APPLY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 items-center rounded-l-full pl-5 pr-2 text-base font-bold hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        2027 함온성 신청
      </a>
      <button
        type="button"
        onClick={close}
        aria-label="신청 안내 닫기"
        className="flex size-12 items-center justify-center rounded-r-full text-xl hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        ×
      </button>
    </div>
  );
};

export default ApplyBanner;
