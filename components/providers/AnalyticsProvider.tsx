"use client";

import posthog from "posthog-js";
import { useEffect } from "react";

// 익명 사용 통계. 키가 없으면(로컬·프리뷰) 아무것도 보내지 않는다
export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // 관리자 화면은 주소와 버튼에 멤버 이름이 있어 띄우지 않는다. 거기서 첫 화면으로 넘어가도 새로 열 때까지 보내지 않는다
    if (window.location.pathname.startsWith("/admin")) return;
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || posthog.__loaded) return; // 이미 띄웠으면 두 번 띄우지 않는다
    posthog.init(key, {
      // Vercel 연동이 넣어 주는 호스트를 따른다(프로젝트 지역과 맞아야 키가 통한다)
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
      person_profiles: "identified_only", // 사람 프로필을 만들지 않는다(identify를 부르지 않으므로)
      autocapture: true, // 클릭 등을 자동으로 모은다
      capture_pageview: true, // 페이지 이동을 모은다
      disable_session_recording: true, // 화면 녹화는 하지 않는다
      mask_all_text: false, // 버튼 글자는 모은다. 기도·말씀 영역은 ph-no-capture로 뺀다
      session_recording: { maskAllInputs: true }, // 녹화를 켜더라도 입력 칸은 가린다
    });
  }, []);

  return children;
}
