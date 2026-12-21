"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { getLocalStorage, setLocalStorage } from "@/lib/localstorage";
import { fetchPrayersForMe } from "@/lib/records-api";
import useDialogStore from "@/stores/dialogStore";
import useUserInfo from "@/stores/userInfo";

const seenKey = (name: string) => `prayersSeenAt:${name}`;

// 마지막으로 본 뒤 누가 나를 위해 기도했으면 화면 위에 띄운다. 누르면 나를 위한 기도 모아보기가 열린다
const PrayerNotice = () => {
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const { isOpen, dialogType, openDialog } = useDialogStore();
  const { data: prayers = [] } = useQuery({
    queryKey: ["prayersForMe", userName],
    queryFn: () => fetchPrayersForMe(userName),
    enabled: !!userName,
    staleTime: 5 * 60 * 1000,
  });

  // localStorage는 브라우저에서만 읽을 수 있어 그린 뒤에 읽는다
  const [seenAt, setSeenAt] = useState<number | null>(null);
  useEffect(() => {
    setSeenAt(userName ? (getLocalStorage<number>(seenKey(userName)) ?? 0) : null);
  }, [userName]);

  const markSeen = () => {
    const now = Date.now();
    setLocalStorage(seenKey(userName), now);
    setSeenAt(now);
  };

  // 다른 길(기록 폼의 버튼)로 모아보기를 열어도 본 것으로 친다
  const isListOpen = isOpen && dialogType === "prayersForMe";
  useEffect(() => {
    if (isListOpen && userName) markSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListOpen, userName]);

  const fresh = seenAt === null ? [] : prayers.filter((prayer) => prayer.at > seenAt);
  if (fresh.length === 0) return null;

  const names = [...new Set(fresh.map((prayer) => prayer.from))];
  const who = names.length === 1 ? `${names[0]} 님이` : `${names[0]} 님 외 ${names.length - 1}명이`;

  return (
    // 자리를 차지하지 않게 화면 위에 띄운다
    <div role="status" className="fixed inset-x-0 top-0 z-30 mx-auto max-w-2xl px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="ph-no-capture relative overflow-hidden rounded-2xl bg-surface shadow-[0_6px_24px_rgb(0,0,0,0.15)]">
        <button
          type="button"
          onClick={() => {
            markSeen();
            openDialog("prayersForMe");
          }}
          className="block w-full bg-primary-soft py-4 pl-4 pr-12 text-left text-foreground [word-break:keep-all] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <span className="block text-lg font-semibold">💝 {who} 나를 위해 기도했어요</span>
          <span className="block text-base text-primary underline underline-offset-4">기도 보기</span>
        </button>
        <button
          type="button"
          onClick={markSeen}
          aria-label="알림 닫기"
          className="absolute right-1 top-1 min-h-11 min-w-11 text-base text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default PrayerNotice;
