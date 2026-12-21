"use client";

import DayMessage from "./DayMessage";
import useDialogStore from "@/stores/dialogStore";
import useStore from "@/hooks/useStore";
import { useUnseenPrayers } from "@/hooks/useUnseenPrayers";
import useUserInfo from "@/stores/userInfo";

// 첫 화면 맨 위: 사이트 이름, 사용법, 이름 버튼과 고른 날(처음엔 오늘) 읽을 말씀
const Header = () => {
  const { openDialog } = useDialogStore();
  // 저장된 이름을 읽기 전에는 undefined
  const userName = useStore(useUserInfo, (state) => state.userName);
  const { unseen } = useUnseenPrayers();

  return (
    <section id="todayReading" className="px-5 pb-3 pt-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <div className="flex shrink-0 items-center gap-2">
          <h1 className="shrink-0 text-base font-semibold text-muted">
            함온성
          </h1>
          <button
            type="button"
            onClick={() => openDialog("help")}
            className="min-h-11 shrink-0 rounded-md px-1 text-sm text-muted underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            사용법
          </button>
        </div>
        {userName !== undefined && (
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openDialog("login")}
              className="ph-no-capture flex min-h-11 min-w-0 items-center rounded-md px-2 text-base hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {userName ? (
                <>
                  <span className="truncate font-bold">{userName}</span>
                  <span className="shrink-0">&nbsp;님</span>
                  <span className="ml-2 shrink-0 text-sm text-muted underline underline-offset-4">
                    바꾸기
                  </span>
                </>
              ) : (
                <span className="shrink-0 font-bold text-primary">
                  이름 입력하기
                </span>
              )}
            </button>
                        {/* 받은 기도는 늘 여기서 연다. 안 본 기도가 있으면 숫자를 붙인다 */}
            {userName && (
              <button
                type="button"
                onClick={() => openDialog("prayersForMe")}
                aria-label={unseen.length > 0 ? `받은 기도, 새로 ${unseen.length}개` : "받은 기도"}
                className={`flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  unseen.length > 0
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-muted bg-surface text-foreground hover:bg-surface-muted"
                }`}
              >
                <span aria-hidden="true">💝</span>
                받은 기도
                {unseen.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="min-w-5 rounded-full bg-primary px-1 text-center text-xs font-bold leading-5 text-on-primary"
                  >
                    {unseen.length}
                  </span>
                )}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="mt-1" aria-live="polite">
        <DayMessage />
      </div>
    </section>
  );
};

export default Header;
