"use client";
import { useQuery } from "@tanstack/react-query";
import ListDialog from "./ListDialog";
import useStore from "@/hooks/useStore";
import { fetchMyWords } from "@/lib/browser/api";
import { useDialogStore } from "@/stores/dialogStore";
import { usePlanStore } from "@/stores/planStore";
import { useUserNameStore } from "@/stores/userNameStore";

// '내 말씀 모아보기' 창: 그해 기록에 담은 말씀을 일차별로 보여 준다
const MyWordsDialog = () => {
  const isOpen = useDialogStore((state) => state.dialog === "myWords");
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";

  const query = useQuery({
    queryKey: ["myWords", userName],
    queryFn: () => fetchMyWords(userName),
    enabled: isOpen && !!userName, // 창이 열려 있고 이름이 있을 때만 부른다
    staleTime: 5 * 60 * 1000, // 5분 동안은 받은 값을 그대로 쓴다
    gcTime: 10 * 60 * 1000, // 아무도 안 쓰면 10분 뒤 버린다
  });

  // 열어 둔 본문의 해에 담은 말씀만 보여 준다. 본문이 없는 날이면 올해
  const currentPlan = usePlanStore((state) => state.currentPlan);
  const year = currentPlan?.date.split("-")[0] ?? String(new Date().getFullYear());
  const words = (query.data ?? []).filter((word) => word.year === year);

  return (
    <ListDialog
      open={isOpen}
      title={`${year}년 말씀 모아보기`}
      what="말씀을"
      query={query}
      emptyText={
        words.length === 0 &&
        `${year}년에 담은 말씀이 아직 없어요. 본문에서 구절을 누르고 기록하면 여기에 모여요.`
      }
    >
      {words.map((word) => (
        <div key={word.index} className="border-b border-border pb-4 last:border-0 last:pb-0">
          <div className="mb-3 font-semibold text-primary">{word.daycount}일차</div>
          <div className="rounded-xl border border-border bg-primary-soft p-4">
            <div className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
              {word.myMessage}
            </div>
          </div>
          <div className="mt-2 text-right text-xs text-muted">
            {new Date(word.date).toLocaleDateString("ko-KR")}
          </div>
        </div>
      ))}
    </ListDialog>
  );
};

export default MyWordsDialog;
