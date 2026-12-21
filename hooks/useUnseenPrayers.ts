import { useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { fetchPrayersForMe } from "@/lib/records-api";
import { usePrayersSeen } from "@/stores/prayersSeen";
import useUserInfo from "@/stores/userInfo";

// 받은 기도 중 마지막으로 본 뒤에 온 것. 알림과 '받은 기도' 숫자가 함께 쓴다
export const useUnseenPrayers = () => {
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const { data: prayers = [] } = useQuery({
    queryKey: ["prayersForMe", userName],
    queryFn: () => fetchPrayersForMe(userName),
    enabled: !!userName,
    staleTime: 5 * 60 * 1000,
  });
  // 저장된 값을 읽기 전(첫 그림)에는 아무것도 새것으로 치지 않는다
  const seenAt = useStore(usePrayersSeen, (state) => state.seenAt[userName] ?? 0);
  const markSeen = usePrayersSeen((state) => state.markSeen);

  const unseen = seenAt === undefined || !userName ? [] : prayers.filter((prayer) => prayer.at > seenAt);
  return { unseen, markSeen: () => userName && markSeen(userName) };
};
