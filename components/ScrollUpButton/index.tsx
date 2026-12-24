"use client";

import { useEffect, useRef, useState } from "react";

// 오른쪽 아래 '맨 위로' 버튼. 위로 올리는 중일 때만 나타난다
const ScrollUpButton = () => {
  const [showButton, setShowButton] = useState(false);
  const lastScrollY = useRef(0); // 바로 전 스크롤 위치. 올리는지 내리는지 비교한다
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      // 위로 올리는 중이고 맨 위에서 300px 넘게 내려와 있을 때만 버튼 표시
      if (currentScrollY < lastScrollY.current && currentScrollY > 300) {
        setShowButton(true);
      } else {
        setShowButton(false);
      }
      lastScrollY.current = currentScrollY;
    };

    // 스크롤 이벤트 리스너 추가
    window.addEventListener("scroll", handleScroll);

    return () => {
      // 컴포넌트 언마운트 시 이벤트 리스너 제거
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <div>
      {showButton && (
        <button
          type="button"
          aria-label="맨 위로"
          className="fixed bottom-5 right-5 z-40 flex size-12 items-center justify-center rounded-full bg-surface-muted text-foreground shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            })
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/free-icon-up-arrow.png" className="size-4" alt="" />
        </button>
      )}
    </div>
  );
};

export default ScrollUpButton;
