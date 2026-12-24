"use client";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Modal from "./Modal";
import useStore from "@/hooks/useStore";
import { useUnseenPrayers } from "@/hooks/useUnseenPrayers";
import { formatDayHeading } from "@/lib/readingRecord";
import { fetchPrayersForMe } from "@/lib/records-api";
import useDialogStore from "@/stores/dialogStore";
import useUserNameStore from "@/stores/userNameStore";

// 다른 사람이 '앞사람을 위한 기도'에 내 이름을 쓰고 남긴 기도를 모아 본다
const PrayersForMeDialog = () => {
  const { isOpen, dialogType, openDialog, closeDialog } = useDialogStore();
  const isDialogOpen = isOpen && dialogType === "prayersForMe";
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";

  const { data: prayers = [], isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["prayersForMe", userName],
    queryFn: () => fetchPrayersForMe(userName),
    enabled: !!userName, // 헤더 알림과 캐시를 같이 쓰므로 창이 닫혀 있어도 받아 둔다
    staleTime: 5 * 60 * 1000,
  });

  // 열면 받은 기도를 모두 본 것으로 친다(헤더와 기록 폼의 숫자가 사라진다)
  const { markSeen } = useUnseenPrayers();
  useEffect(() => {
    if (isDialogOpen) markSeen();
    // 창이 열릴 때 한 번만 부르려고 markSeen은 일부러 뺀다(매번 새 함수라 넣으면 계속 불린다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDialogOpen]);

  const now = new Date(); // 날짜 머리말의 '오늘'·'어제' 기준

  return (
    <Modal open={isDialogOpen} title="내가 받은 기도" onClose={closeDialog} panelClassName="flex max-h-[80vh] flex-col">
      {/* 목록만 스크롤된다. ph-no-capture: 기도 글은 통계로 보내지 않는다 */}
      <div className="ph-no-capture mt-4 min-h-0 flex-1 overflow-y-auto pr-1 pb-4">
        <div className="flex flex-col gap-6">
          {/* 이름 없음 → 불러오는 중 → 오류 → 빈 목록 → 목록 순으로 하나만 보인다 */}
          {!userName ? (
            <div className="py-8 text-center">
              <p className="text-base text-muted [word-break:keep-all]">이름을 먼저 입력해 주세요.</p>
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
              <div className="h-5 w-5 animate-spin rounded-full border-b-2 border-primary" aria-hidden="true"></div>
              기도를 불러오는 중...
            </div>
          ) : error ? (
            <div role="alert" className="py-8 text-center">
              <p className="text-base text-danger [word-break:keep-all]">
                기도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.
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
          ) : prayers.length === 0 ? (
            <div className="py-8 text-center text-base text-muted [word-break:keep-all]">
              아직 받은 기도가 없어요. 누군가 &lsquo;앞사람을 위한 기도&rsquo;에 {userName} 님 이름을 쓰면 여기에 모여요.
            </div>
          ) : (
            // 최신순이라 같은 날 기도는 붙어 있다. 날이 바뀌는 곳에 머리말을 단다
            prayers.map((prayer, i) => {
              const heading = formatDayHeading(new Date(prayer.at), now);
              // 첫 기도이거나 앞 기도와 날이 다르면 새 날
              const isNewDay = i === 0 || formatDayHeading(new Date(prayers[i - 1].at), now) !== heading;
              return (
                <section key={prayer.id} aria-label={isNewDay ? heading : undefined}>
                  {isNewDay && (
                    <h3 className={`mb-3 text-sm font-semibold text-muted ${i === 0 ? "" : "border-t border-border pt-5"}`}>
                      {heading}
                    </h3>
                  )}
                  <div className="mb-2 font-semibold text-primary">
                    💝 {prayer.from} 님{prayer.daycount && ` · ${prayer.daycount}일차`}
                  </div>
                  <div className="rounded-xl border border-border bg-primary-soft p-4">
                    <div className="whitespace-pre-wrap text-base leading-relaxed text-foreground">{prayer.text}</div>
                  </div>
                </section>
              );
            })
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

export default PrayersForMeDialog;
