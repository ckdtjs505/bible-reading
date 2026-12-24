"use client";
import useStore from "@/hooks/useStore";
import Modal from "./Modal";
import useDialogStore from "@/stores/dialogStore";
import useUserInfoStore from "@/stores/userInfoStore";
import { usePlanStore } from "@/stores/planStore";
import { useQuery } from "@tanstack/react-query";
import { fetchMyWords } from "@/lib/records-api";

// '내 말씀 모아보기' 창: 그해 기록에 담은 말씀을 일차별로 보여 준다
const MyWordsDialog: React.FC = () => {
  const { isOpen, dialogType, openDialog, closeDialog } = useDialogStore();
  const isMyWordsOpen = isOpen && dialogType === "myWords";
  const userName = useStore(useUserInfoStore, (state) => state.userName) || "";

  const {
    data: allWords = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["myWords", userName],
    queryFn: () => fetchMyWords(userName),
    // 다이얼로그가 열려있고 사용자 이름이 있을 때만 API 호출 (자동 최적화)
    enabled: isMyWordsOpen && !!userName,
    staleTime: 5 * 60 * 1000, // 5분 동안은 캐시된 데이터(기존 데이터)를 사용하여 재요청 방지
    gcTime: 10 * 60 * 1000, // 10분 동안 사용안하면 메모리에서 지움
  });

  // 열어 둔 본문의 해에 담은 말씀만 보여 준다. 본문이 없는 날이면 올해
  const currentPlan = usePlanStore((state) => state.currentPlan);
  const year = currentPlan?.date.split("-")[0] ?? String(new Date().getFullYear());
  const words = allWords.filter((word) => word.year === year);

  return (
    <Modal open={isMyWordsOpen} title={`${year}년 말씀 모아보기`} onClose={closeDialog} panelClassName="flex max-h-[80vh] flex-col">
      {/* 목록만 스크롤되고 아래 닫기 버튼은 늘 보인다. ph-no-capture: 말씀 글은 통계로 보내지 않는다 */}
      <div className="ph-no-capture mt-4 min-h-0 flex-1 overflow-y-auto pr-1 pb-4">
        <div className="flex flex-col gap-6">
          {/* 이름 없음 → 불러오는 중 → 오류 → 빈 목록 → 목록 순으로 하나만 보인다 */}
          {!userName ? (
            <div className="py-8 text-center">
              <p className="text-base text-muted [word-break:keep-all]">
                이름을 먼저 입력해 주세요.
              </p>
              <button
                type="button"
                onClick={() => openDialog("login")}
                className="mt-4 min-h-11 rounded-md bg-primary px-6 text-base font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                이름 입력하기
              </button>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-center text-base text-muted">
              <div
                className="h-5 w-5 animate-spin rounded-full border-b-2 border-primary"
                aria-hidden="true"
              ></div>
              말씀을 불러오는 중...
            </div>
          ) : error ? (
            <div role="alert" className="py-8 text-center">
              <p className="text-base text-danger [word-break:keep-all]">
                말씀을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.
              </p>
              <button
                type="button"
                disabled={isFetching}
                aria-busy={isFetching}
                onClick={() => refetch()}
                className="mt-4 min-h-11 rounded-md bg-primary px-6 text-base font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70"
              >
                {isFetching ? "불러오는 중…" : "다시 시도"}
              </button>
            </div>
          ) : words.length === 0 ? (
            <div className="py-8 text-center text-base text-muted [word-break:keep-all]">
              {year}년에 담은 말씀이 아직 없어요. 본문에서 구절을 누르고 기록하면 여기에 모여요.
            </div>
          ) : (
            words.map((word) => (
              <div key={word.index} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <div className="mb-3 font-semibold text-primary">{word.daycnt}일차</div>
                <div className="rounded-xl border border-border bg-primary-soft p-4">
                  <div className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
                    {word.myMessage}
                  </div>
                </div>
                <div className="mt-2 text-right text-xs text-muted">
                  {new Date(word.Timestamp).toLocaleDateString("ko-KR")}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-center border-t border-border bg-surface pt-4">
        <button
          type="button"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-surface-muted px-6 text-base font-semibold text-foreground transition-colors hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
          onClick={closeDialog}
        >
          닫기
        </button>
      </div>
    </Modal>
  );
};

export default MyWordsDialog;
