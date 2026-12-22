import { useEffect } from "react";
import useStore from "@/hooks/useStore";
import { getReadIndexes } from "@/lib/records-api";
import useUserInfo, { readKey } from "@/stores/userInfo";

// 이름이 있으면 서버에서 읽은 날을 받아 스토어에 넣는다. 달력과 이어 읽기가 이 값을 쓴다
export const useReadRecords = () => {
  const userName = useStore(useUserInfo, (state) => state.userName);
  const hasHydrated = useStore(useUserInfo, (state) => state._hasHydrated);
  const { setCompletedIndexList, setRecordsError, recordsRetry } = useUserInfo();

  useEffect(() => {
    // 이름이 없으면 창을 띄우지 않는다: 처음 온 사람도 오늘 분량부터 보고, 이름은 저장할 때 받는다
    if (!hasHydrated || !userName) return;
    // 불러오는 사이 이름을 바꾸면 앞사람의 늦은 응답은 버린다
    let isStale = false;
    const fetchData = async () => {
      try {
        // 달력을 넘겨 보는 작년·내년 기록도 함께 불러온다
        const thisYear = new Date().getFullYear();
        const years = [thisYear - 1, thisYear, thisYear + 1].map(String);
        const lists = await Promise.all(years.map((year) => getReadIndexes(userName, year)));
        // 해마다 분량 번호가 겹치므로 "해-번호" 모양으로 합쳐 넣는다
        if (!isStale)
          setCompletedIndexList(lists.flatMap((indexes, i) => indexes.map((index) => readKey(years[i], index))));
      } catch (err) {
        console.log(err);
        if (!isStale) setRecordsError(true); // 화면에 '다시 불러오기'를 띄운다
      }
    };

    fetchData();
    return () => {
      isStale = true;
    };
    // recordsRetry가 오르면(다시 불러오기) 다시 실행된다
  }, [userName, hasHydrated, recordsRetry, setCompletedIndexList, setRecordsError]);
};
