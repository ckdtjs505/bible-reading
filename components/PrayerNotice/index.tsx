"use client";

import { useEffect, useState } from "react";
import useStore from "@/hooks/useStore";
import { useUnseenPrayers } from "@/hooks/useUnseenPrayers";
import { kstDateKey } from "@/lib/planDays";
import useDialogStore from "@/stores/dialogStore";
import { usePrayersSeen } from "@/stores/prayersSeen";
import useUserInfo from "@/stores/userInfo";

// 글과 버튼을 보고 누를 만큼만 띄운다. 놓쳐도 '받은 기도' 옆 숫자가 남는다
const SHOW_MS = 5000;

// 오늘 받은 기도를 아직 안 봤으면 하루에 한 번, 화면 위에 잠깐 띄운다. 저절로 사라져도 본 것으로 치지 않는다
const PrayerNotice = () => {
  const { unseen, markSeen } = useUnseenPrayers();
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const noticedOn = useStore(
    usePrayersSeen,
    (state) => state.noticedOn[userName],
  );
  const markNoticed = usePrayersSeen((state) => state.markNoticed);
  const { isOpen, dialogType, openDialog } = useDialogStore();
  const [isVisible, setIsVisible] = useState(false);

  const today = kstDateKey(new Date());
  // 알림은 오늘 받은 기도만. 지난 기도는 '받은 기도' 숫자로만 남는다
  const todays = unseen.filter((prayer) => kstDateKey(new Date(prayer.at)) === today);
  const shouldNotice = todays.length > 0 && noticedOn !== today;
  useEffect(() => {
    if (!shouldNotice) return;
    markNoticed(userName, today);
    setIsVisible(true);
    const timer = setTimeout(() => setIsVisible(false), SHOW_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldNotice]);

  // 다른 길('받은 기도' 버튼)로 열어도 본 것으로 친다
  const isListOpen = isOpen && dialogType === "prayersForMe";
  useEffect(() => {
    if (isListOpen) markSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListOpen]);

  const names = [...new Set(todays.map((prayer) => prayer.from))];
  const who =
    names.length === 1
      ? `${names[0]} 님이`
      : `${names[0]} 님 외 ${names.length - 1}명이`;
  const show = isVisible && !isListOpen && todays.length > 0;

  return (
    // 자리를 차지하지 않게 화면 위에 띄운다
    <div
      role="status"
      className={`fixed inset-x-0 top-0 z-30 mx-auto max-w-2xl px-3 pt-[max(0.75rem,env(safe-area-inset-top))] transition-[transform,visibility] duration-500 ease-out motion-reduce:transition-none ${
        show ? "visible translate-y-0" : "invisible -translate-y-full"
      }`}
    >
      {todays.length > 0 && (
        // primary-soft가 비치는 색인 테마가 있어 surface를 한 겹 깐다
        <div className="overflow-hidden rounded-2xl bg-surface shadow-[0_6px_24px_rgb(0,0,0,0.15)]">
          <button
            type="button"
            onClick={() => openDialog("prayersForMe")}
            className="ph-no-capture flex w-full items-center gap-3 bg-primary-soft p-4 text-left text-foreground [word-break:keep-all] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            <span className="flex-1 text-lg font-semibold">💝 {who} 나를 위해 기도했어요</span>
            {/* 띠 전체가 버튼이지만, 누를 수 있다는 걸 알아보게 버튼 모양을 따로 보여 준다 */}
            <span className="shrink-0 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-base font-bold text-on-primary">
              기도 보기 ›
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default PrayerNotice;
