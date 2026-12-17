"use client";

import { useQuery } from "@tanstack/react-query";
import { useSchedules } from "@/hooks/useSchedules";
import { kstDateKey, planOnKey } from "@/lib/planDays";
import { fetchTodayCount } from "@/lib/records-api";
import { formatKstTime } from "@/lib/readingRecord";
import { getTodayMessage } from "@/lib/todayCount";
import useUserInfo, { readKey } from "@/stores/userInfo";
import useVerses from "@/stores/verses";

// 달력 아래 오늘 함온성을 진행한 사람 수와 한마디. 설정에서 끌 수 있다
const TodayCount = () => {
  // 일정을 불러온 뒤 브라우저에서만 그려지므로 저장된 값을 바로 읽어도 SSR과 어긋나지 않는다
  const isOn = useVerses((state) => state.showTodayCount !== false);
  const { data: count, isError } = useQuery({
    queryKey: ["todayCount"],
    queryFn: fetchTodayCount,
    enabled: isOn,
    staleTime: 60 * 1000,
    // 여러 번 다시 시도하면 한참 뒤에 이 칸이 사라지며 읽던 화면이 움직인다
    retry: 1,
  });
  const completedIndexList = useUserInfo((state) => state.completedIndexList);
  const now = new Date();
  const today = kstDateKey(now);
  const { data: schedules = [] } = useSchedules(today.split("-")[0]);

  // 못 불러와도 읽기와 기록은 그대로 할 수 있게 이 칸만 뺀다
  if (!isOn || (isError && count === undefined)) return null;
  const plan = planOnKey(today, schedules);
  const message =
    count === undefined
      ? null
      : getTodayMessage({
          count,
          hasPlan: plan !== null,
          isRead: plan !== null && completedIndexList.includes(readKey(plan.date, plan.index)),
          hour: Number(formatKstTime(now).slice(0, 2)),
        });

  return (
    // 불러오는 동안에도 같은 높이를 차지해 아래 내용이 밀리지 않는다
    <div className="flex h-[4.5rem] flex-col items-center justify-center border-b border-border px-4 text-center">
      {message && (
        <>
          <p className="text-base font-semibold">{message.title}</p>
          <p className="text-base text-muted">{message.comment}</p>
        </>
      )}
    </div>
  );
};

export default TodayCount;
