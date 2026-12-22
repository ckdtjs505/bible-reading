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
  const { unseen } = useUnseenPrayers(); // 오늘 받았는데 아직 안 본 기도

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
        {/* 저장된 이름을 읽은 뒤에만 그려, '이름 입력하기'가 잠깐 비치지 않게 한다 */}
        {userName !== undefined && (
          <div className="flex min-w-0 items-center gap-1">
            {/* 이름 버튼. 이름이 없으면 '이름 입력하기', 누르면 이름 창이 열린다. ph-no-capture: 이름은 통계로 보내지 않는다 */}
            <button
              type="button"
              onClick={() => openDialog("login")}
              className="ph-no-capture flex min-h-11 min-w-0 items-center rounded-md px-2 text-base hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {userName ? (
                <>
                  <span className="truncate font-bold">{userName}</span>
                  <span className="shrink-0">&nbsp;님</span>
                  {/* 받은 기도 버튼이 뜨면 좁은 휴대폰에서 이름이 잘리지 않게 '바꾸기'를 잠시 뺀다. 이름을 눌러도 바꿀 수 있다 */}
                  {unseen.length === 0 && (
                    <span className="ml-2 shrink-0 text-sm text-muted underline underline-offset-4">
                      바꾸기
                    </span>
                  )}
                </>
              ) : (
                <span className="shrink-0 font-bold text-primary">
                  이름 입력하기
                </span>
              )}
            </button>
                        {/* 헤더가 붐비지 않게 안 본 기도가 있을 때만 띄운다. 지난 기도는 기록 폼의 '받은 기도'에서 본다 */}
            {userName && unseen.length > 0 && (
              <button
                type="button"
                onClick={() => openDialog("prayersForMe")}
                aria-label={`받은 기도, 새로 ${unseen.length}개`}
                className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-primary bg-primary-soft px-3 text-sm font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span aria-hidden="true">💝</span>
                받은 기도
                <span
                  aria-hidden="true"
                  className="min-w-5 rounded-full bg-primary px-1 text-center text-xs font-bold leading-5 text-on-primary"
                >
                  {unseen.length}
                </span>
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
