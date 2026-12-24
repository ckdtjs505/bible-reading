import { useQuery, useQueryClient } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { toReadKey } from "@/lib/dailyPlan";
import { fetchReadIndexes } from "@/lib/browser/api";
import { useUserNameStore } from "@/stores/userNameStore";

// 달력을 넘겨 보는 작년·내년 기록도 함께 불러온다.
// 해마다 분량 번호가 겹치므로 "해-번호"(toReadKey) 모양으로 합친다
const fetchReadKeys = async (userName: string) => {
  const thisYear = new Date().getFullYear();
  const years = [thisYear - 1, thisYear, thisYear + 1].map(String);
  const lists = await Promise.all(years.map((year) => fetchReadIndexes(userName, year)));
  return lists.flatMap((indexes, i) => indexes.map((index) => toReadKey(years[i], index)));
};

// 내가 읽은 분량을 서버에서 받는다. 이름이 없으면 부르지 않고 빈 목록이다
export const useReadRecords = () => {
  const userName = useStore(useUserNameStore, (state) => state.userName);
  const queryClient = useQueryClient();
  const queryKey = ["readRecords", userName];
  const { data, isLoading, isLoadingError, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchReadKeys(userName!),
    enabled: !!userName,
  });

  // 방금 기록한 분량을 바로 읽음으로 표시하고, 서버 목록도 다시 받는다
  const addRead = async (key: string) => {
    await queryClient.cancelQueries({ queryKey }); // 기록하기 전에 떠난 요청이 늦게 와서 덮어쓰지 않게
    queryClient.setQueryData<string[]>(queryKey, (old) => old && [...old, key]);
    queryClient.invalidateQueries({ queryKey });
  };

  return { readKeys: data ?? [], isLoaded: data !== undefined, isLoading, isLoadingError, refetch, addRead };
};
