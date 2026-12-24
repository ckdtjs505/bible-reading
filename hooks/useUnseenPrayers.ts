import { useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { getKstMidnight } from "@/lib/readingRecord";
import { fetchPrayersForMe } from "@/lib/records-api";
import { usePrayersSeenStore } from "@/stores/prayersSeenStore";
import useUserNameStore from "@/stores/userNameStore";

// 오늘(한국 시간) 받은 기도 중 마지막으로 본 뒤에 온 것. 알림과 '받은 기도' 숫자가 함께 쓴다
export const useUnseenPrayers = () => {
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";
  const { data: prayers = [] } = useQuery({
    queryKey: ["prayersForMe", userName],
    queryFn: () => fetchPrayersForMe(userName),
    enabled: !!userName,
    staleTime: 5 * 60 * 1000, // 5분 동안은 다시 묻지 않는다
  });
  // 저장된 값을 읽기 전(첫 그림)에는 아무것도 새것으로 치지 않는다
  const seenAt = useStore(usePrayersSeenStore, (state) => state.seenAt[userName] ?? 0);
  const markSeen = usePrayersSeenStore((state) => state.markSeen);

  // 지난날 기도는 알림으로 띄우지 않는다
  const since = Math.max(seenAt ?? 0, getKstMidnight(new Date()).getTime());
  const unseen = seenAt === undefined || !userName ? [] : prayers.filter((prayer) => prayer.at > since);
  return { unseen, markSeen: () => userName && markSeen(userName) };
};
