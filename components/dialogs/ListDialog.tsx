import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import Modal from "./Modal";
import useStore from "@/hooks/useStore";
import { useDialogStore } from "@/stores/dialogStore";
import { useUserNameStore } from "@/stores/userNameStore";

interface ListDialogProps {
  open: boolean;
  title: string;
  what: string; // 불러오는 것. 조사까지 쓴다("말씀을")
  query: Pick<UseQueryResult, "isLoading" | "isFetching" | "error" | "refetch">;
  emptyText: ReactNode; // 목록이 비었을 때만 넘긴다. 그 밖에는 false
  children: ReactNode; // 목록
}

// 내 이름으로 모아 보는 창(내 말씀, 받은 기도)의 공통 틀
const ListDialog = ({ open, title, what, query, emptyText, children }: ListDialogProps) => {
  const { openDialog, closeDialog } = useDialogStore();
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";
  const { isLoading, isFetching, error, refetch } = query;

  return (
    <Modal open={open} title={title} onClose={closeDialog} panelClassName="flex max-h-[80vh] flex-col">
      {/* 목록만 스크롤되고 아래 닫기 버튼은 늘 보인다. ph-no-capture: 말씀과 기도 글은 통계로 보내지 않는다 */}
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
              {what} 불러오는 중...
            </div>
          ) : error ? (
            <div role="alert" className="py-8 text-center">
              <p className="text-base text-danger [word-break:keep-all]">
                {what} 불러오지 못했어요. 인터넷 연결을 확인해 주세요.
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
          ) : emptyText ? (
            <div className="py-8 text-center text-base text-muted [word-break:keep-all]">{emptyText}</div>
          ) : (
            children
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

export default ListDialog;
