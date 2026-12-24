"use client";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import ListDialog from "./ListDialog";
import useStore from "@/hooks/useStore";
import { useUnseenPrayers } from "@/hooks/useUnseenPrayers";
import { formatDayHeading } from "@/lib/date";
import { fetchPrayersForMe } from "@/lib/browser/api";
import { useDialogStore } from "@/stores/dialogStore";
import { useUserNameStore } from "@/stores/userNameStore";

// 다른 사람이 '앞사람을 위한 기도'에 내 이름을 쓰고 남긴 기도를 모아 본다
const PrayersForMeDialog = () => {
  const isOpen = useDialogStore((state) => state.dialog === "prayersForMe");
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";

  const query = useQuery({
    queryKey: ["prayersForMe", userName],
    queryFn: () => fetchPrayersForMe(userName),
    enabled: !!userName, // 헤더 알림과 캐시를 같이 쓰므로 창이 닫혀 있어도 받아 둔다
    staleTime: 5 * 60 * 1000,
  });
  const prayers = query.data ?? [];

  // 열면 받은 기도를 모두 본 것으로 친다(헤더와 기록 폼의 숫자가 사라진다)
  const { markSeen } = useUnseenPrayers();
  useEffect(() => {
    if (isOpen) markSeen();
    // 창이 열릴 때 한 번만 부르려고 markSeen은 일부러 뺀다(매번 새 함수라 넣으면 계속 불린다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const now = new Date(); // 날짜 머리말의 '오늘'·'어제' 기준

  return (
    <ListDialog
      open={isOpen}
      title="내가 받은 기도"
      what="기도를"
      query={query}
      emptyText={
        prayers.length === 0 &&
        `아직 받은 기도가 없어요. 누군가 ‘앞사람을 위한 기도’에 ${userName} 님 이름을 쓰면 여기에 모여요.`
      }
    >
      {/* 최신순이라 같은 날 기도는 붙어 있다. 날이 바뀌는 곳에 머리말을 단다 */}
      {prayers.map((prayer, i) => {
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
      })}
    </ListDialog>
  );
};

export default PrayersForMeDialog;
