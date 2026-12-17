"use client";

import { useQuery } from "@tanstack/react-query";
import { useSchedules } from "@/hooks/useSchedules";
import { kstDateKey, planOnKey } from "@/lib/planDays";
import { fetchTodayCount } from "@/lib/records-api";
import useVerses from "@/stores/verses";

// 달력 아래 한 줄: 오늘 함온성을 진행한 사람 수. 설정에서 끌 수 있다
const TodayCount = () => {
  // 일정을 불러온 뒤 브라우저에서만 그려지므로 저장된 값을 바로 읽어도 SSR과 어긋나지 않는다
  const isOn = useVerses((state) => state.showTodayCount !== false);
  const { data: count, isError } = useQuery({
    queryKey: ["todayCount"],
    queryFn: fetchTodayCount,
    enabled: isOn,
    staleTime: 60 * 1000,
    // 여러 번 다시 시도하면 한참 뒤에 이 줄이 사라지며 읽던 화면이 움직인다
    retry: 1,
  });
  const today = kstDateKey(new Date());
  const { data: schedules = [] } = useSchedules(today.split("-")[0]);

  // 못 불러와도 읽기와 기록은 그대로 할 수 있게 이 줄만 뺀다
  if (!isOn || (isError && count === undefined)) return null;
  if (count === 0 && !planOnKey(today, schedules)) return null;

  return (
    // 불러오는 동안에도 같은 높이를 차지해 아래 내용이 밀리지 않는다
    <p className="flex h-12 items-center justify-center border-b border-border px-4 text-base">
      {count === 0 ? (
        "오늘의 첫 번째로 함온성을 진행해 보세요"
      ) : count ? (
        <span>
          오늘 <strong>{count}명</strong>이 함온성을 진행했어요
        </span>
      ) : null}
    </p>
  );
};

export default TodayCount;
