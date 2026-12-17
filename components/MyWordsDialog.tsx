"use client";
import useStore from "@/stores/useStore";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import useDialogStore from "@/stores/dialogStore";
import useUserInfo from "@/stores/userInfo";
import { useQuery } from "@tanstack/react-query";
import { fetchMyWords } from "@/lib/records-api";

const MyWordsDialog: React.FC = () => {
  const { isOpen, dialogType, openDialog, closeDialog } = useDialogStore();
  const isMyWordsOpen = isOpen && dialogType === "myWords";
  const userName = useStore(useUserInfo, (state) => state.userName) || "";

  const {
    data: words = [],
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

  // 기록한 날이 아니라 일정의 해로 나눈다. 최근 해가 위로
  const years = [...new Set(words.map((word) => word.year))].sort().reverse();

  const close = () => {
    closeDialog();
  };

  return (
    <Dialog
      open={isMyWordsOpen}
      as="div"
      onClose={close}
      className="relative z-50 focus:outline-none"
    >
      <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="relative flex max-h-[80vh] w-full max-w-md flex-col rounded-xl border bg-surface p-6 text-foreground">
            <DialogTitle className="mb-4 pr-10 text-xl font-bold [word-break:keep-all]">
              내게 주신 말씀 모아보기
            </DialogTitle>
            <button
              type="button"
              onClick={close}
              aria-label="닫기"
              className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-md text-muted hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>

            <div className="ph-no-capture min-h-0 flex-1 overflow-y-auto pr-1 pb-4">
              <div className="flex flex-col gap-6">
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
                    아직 담은 말씀이 없어요. 본문에서 구절을 누르고 기록하면 여기에 모여요.
                  </div>
                ) : (
                  years.map((year) => (
                    <section key={year} aria-labelledby={`my-words-${year}`}>
                      <h3
                        id={`my-words-${year}`}
                        className="sticky top-0 bg-surface pb-3 text-lg font-bold text-foreground"
                      >
                        {year}년
                      </h3>
                      <div className="flex flex-col gap-6">
                        {words
                          .filter((word) => word.year === year)
                          .map((word) => (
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
                          ))}
                      </div>
                    </section>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 flex justify-center border-t border-border bg-surface pt-4">
              <button
                type="button"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-surface-muted px-6 text-base font-semibold text-foreground transition-colors hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
                onClick={close}
              >
                닫기
              </button>
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default MyWordsDialog;
