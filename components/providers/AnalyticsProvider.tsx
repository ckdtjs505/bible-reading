"use client";

import posthog from "posthog-js";
import { useEffect } from "react";

// 익명 사용 통계. 키가 없으면(로컬·프리뷰) 아무것도 보내지 않는다
export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || posthog.__loaded) return;
    posthog.init(key, {
      // Vercel 연동이 넣어 주는 호스트를 따른다(프로젝트 지역과 맞아야 키가 통한다)
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
      person_profiles: "identified_only",
      autocapture: true,
      capture_pageview: true,
      disable_session_recording: true,
      mask_all_text: false,
      session_recording: { maskAllInputs: true },
    });
  }, []);

  return children;
}
