"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useReadRecords } from "@/hooks/useReadRecords";
import { useSchedules } from "@/hooks/useSchedules";
import { formatKstTime, toKstDateKey } from "@/lib/date";
import { planOnKey, toReadKey } from "@/lib/dailyPlan";
import { fetchTodayCount } from "@/lib/browser/api";
import { getTodayMessage } from "./todayMessage";
import { useBibleSettingsStore } from "@/stores/bibleSettingsStore";

// 어르신도 두 줄을 천천히 읽을 수 있는 시간
const SHOW_MS = 7000;

// 열면 화면 아래에서 잠깐 올라왔다 내려가는 하늘색 띠: 오늘 함온성을 진행한 사람 수와 한마디. 설정에서 끌 수 있다
const TodayCount = () => {
  // 일정을 불러온 뒤 브라우저에서만 그려지므로 저장된 값을 바로 읽어도 SSR과 어긋나지 않는다
  const isOn = useBibleSettingsStore((state) => state.showTodayCount !== false);
  const { data: count } = useQuery({
    queryKey: ["todayCount"],
    queryFn: fetchTodayCount,
    enabled: isOn, // 설정에서 껐으면 부르지도 않는다
  });
  const { readKeys, isLoading } = useReadRecords(); // 내가 오늘 읽었는지 보려고
  const now = new Date();
  const today = toKstDateKey(now);
  const { data: schedules = [] } = useSchedules(today.split("-")[0]);

  const isReady = isOn && count !== undefined && !isLoading; // 인원과 내 읽은 날을 받았으면 띄울 준비가 된 것
  const [isVisible, setIsVisible] = useState(false);
  // 준비되면 올렸다가 7초 뒤 내린다
  useEffect(() => {
    if (!isReady) return;
    setIsVisible(true);
    const timer = setTimeout(() => setIsVisible(false), SHOW_MS);
    return () => {
      clearTimeout(timer);
      setIsVisible(false);
    };
  }, [isReady]);

  const plan = planOnKey(today, schedules); // 오늘 분량(없으면 null)
  // 인원, 오늘 본문 유무, 내가 읽었는지, 지금 시각으로 제목과 한마디를 고른다
  const message =
    count === undefined
      ? null
      : getTodayMessage({
          count,
          hasPlan: plan !== null,
          isRead: plan !== null && readKeys.includes(toReadKey(plan.date, plan.index)),
          hour: Number(formatKstTime(now).slice(0, 2)),
        });

  return (
    // 자리를 차지하지 않게 띄운다
    <div
      role="status"
      // 숨길 때는 아래로 내려 화면 밖으로 뺀다(translate-y-full)
      className={`fixed inset-x-0 bottom-0 z-30 mx-auto max-w-2xl transition-[transform,visibility] duration-500 ease-out motion-reduce:transition-none ${
        isVisible ? "visible translate-y-0" : "invisible translate-y-full"
      }`}
    >
      {message && (
        // primary-soft가 비치는 색인 테마가 있어 surface를 한 겹 깐다
        <div className="overflow-hidden rounded-t-2xl bg-surface shadow-[0_-6px_24px_rgb(0,0,0,0.1)]">
          {/* 작은 ✕를 맞추지 않아도 되게 띠 전체가 닫기 버튼이다 */}
          <button
            type="button"
            onClick={() => setIsVisible(false)}
            className="relative block w-full bg-primary-soft px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-center text-foreground [word-break:keep-all] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            <span className="block text-lg font-semibold">
              {/* 인원만 파랗게: "N명"으로 쪼개면 홀수 번째 조각이 인원이다 */}
              {message.title.split(/(\d+명)/).map((part, i) =>
                i % 2 ? (
                  <span key={i} className="text-primary">
                    {part}
                  </span>
                ) : (
                  part
                )
              )}
            </span>
            <span className="block text-base">{message.comment}</span>
            <span aria-hidden="true" className="absolute right-3 top-2 text-base text-muted">
              ✕
            </span>
            <span className="sr-only">닫기</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default TodayCount;
