import { openPlanAndScroll, useCatchUp } from "@/hooks/useCatchUp";
import { track } from "@/lib/browser/analytics";
import { formatMonthDay } from "@/lib/date";
import { nextMissed } from "@/lib/dailyPlan";
import { usePlanStore } from "@/stores/planStore";

// 기록 뒤 창에서 다음 갈 곳을 고르는 글자 버튼
const SHEET_LINK =
  "min-h-11 rounded-md px-4 text-base font-semibold text-foreground underline underline-offset-4 [word-break:keep-all] hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

// 기록 뒤: 이어 읽는 중이면 다음 갈 곳을 고르게 하고, 아니면 밀린 날이 있을 때 이어 읽기를 권한다
const NextReading = ({ onClose }: { onClose: () => void }) => {
  const { currentPlan, isCatchingUp, setCurrentPlan, startCatchUp } = usePlanStore();
  const catchUp = useCatchUp();
  if (!currentPlan || !catchUp) return null; // 기록을 아직 못 받았으면 아무것도 권하지 않는다

  const { missed, todayPlan } = catchUp;

  // 평소처럼 읽은 경우: 밀린 날이 있으면 가장 이른 날부터 이어 읽기를 권한다
  if (!isCatchingUp) {
    if (missed.length === 0) return null;
    return (
      <button
        type="button"
        onClick={() => {
          track({ name: "catch_up_clicked", from: "after_record" });
          onClose();
          openPlanAndScroll(() => startCatchUp(missed[0]));
        }}
        className={SHEET_LINK}
      >
        지난 말씀 이어서 읽기 <span className="whitespace-nowrap">({formatMonthDay(missed[0].date)}부터)</span>
      </button>
    );
  }

  // 이어 읽는 중인 경우: 다음 밀린 날과 오늘 중에서 고르게 한다
  const nextPlan = nextMissed(missed, currentPlan.date);

  const goToToday = () => {
    onClose();
    if (todayPlan) {
      openPlanAndScroll(() => setCurrentPlan(todayPlan));
    } else {
      // 오늘 읽을 말씀이 없으면 빈 날 안내가 보이는 맨 위로 간다
      setCurrentPlan(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="flex flex-wrap justify-center">
      {nextPlan && (
        <button
          type="button"
          onClick={() => {
            onClose();
            openPlanAndScroll(() => startCatchUp(nextPlan));
          }}
          className={SHEET_LINK}
        >
          다음 말씀 읽기
        </button>
      )}
      <button type="button" onClick={goToToday} className={SHEET_LINK}>
        오늘로 가기
      </button>
    </div>
  );
};

export default NextReading;
