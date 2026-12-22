"use client";

import { useEffect, useState } from "react";
import { verseKey } from "@/lib/footprints";
import { groupMarks, type MarkGroup } from "@/lib/verseMarks";
import { usePlans } from "@/stores/plan";
import { useReceivedMessages } from "@/stores/todayMessage";
import useVerses from "@/stores/verses";

const MARK_HEIGHT = 28; // 누르는 자리 높이(h-7)

// 화면 끝에 붙은 짧은 세로 선. 형광펜과 같은 색이다.
// 흐리게 하면 안 보이고, 가로로 길면 본문 쪽을 차지해서 폭 6px짜리 세로 선으로 했다.
// 이어서 담은 절이 많으면 그 범위만큼 길어진다(최소 20px).
// 노랑은 흰 바탕과 대비가 거의 없어(1.07:1) 윤곽선 대신 왼쪽에 옅은 그림자를 둔다.
// 모서리는 2px만 굴려 알약처럼 보이지 않게 하고, 누르려 하면 길이는 두고 폭만 넓어진다
export const Ribbon = () => (
  <span
    aria-hidden="true"
    className="block h-full min-h-5 w-1.5 origin-right rounded-l-sm bg-[var(--app-mark)] shadow-[-1px_0_3px_rgb(0_0_0/0.3)] transition-transform duration-150 group-hover:scale-x-150 group-focus-visible:scale-x-150 group-active:scale-x-150 motion-reduce:transition-none"
  />
);

// 화면 오른쪽 끝(스크롤바 자리)에 담은 구절의 위치를 표시한다. 누르면 그 구절로 간다.
// 휴대폰 스크롤바에는 표시를 넣을 수 없어 따로 겹쳐 그린다
const VerseMarks = () => {
  const { currentPlan } = usePlans();
  const messages = useReceivedMessages((state) => state.messages);
  const [marks, setMarks] = useState<MarkGroup[]>([]);
  const [isReading, setIsReading] = useState(false);
  const showMarks = useVerses((state) => state.showMarks);
  const picked = currentPlan ? messages[currentPlan.date] : undefined;

  useEffect(() => {
    const update = () => {
      const pageHeight = document.documentElement.scrollHeight;
      const found = (picked ?? []).flatMap((ref) => {
        const id = `verse-${verseKey(ref)}`;
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (!rect) return [];
        const ratio = (rect.top + window.scrollY + rect.height / 2) / pageHeight;
        return [{ id, label: `${ref.book} ${ref.chapter}:${ref.verse}`, ratio }];
      });
      setMarks(groupMarks(found, MARK_HEIGHT / window.innerHeight));
    };
    update();
    // 본문을 불러오거나 글자 크기를 바꾸면 페이지 길이가 달라진다
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [picked]);

  // 달력이나 기록을 볼 때는 거슬리지 않게, 화면 한가운데에 본문이 있을 때만 보인다
  useEffect(() => {
    const verses = document.getElementById("verses");
    if (!verses) return;
    const observer = new IntersectionObserver(([entry]) => setIsReading(entry.isIntersecting), {
      rootMargin: "-50% 0px",
    });
    observer.observe(verses);
    return () => observer.disconnect();
  }, []);

  if (!showMarks || marks.length === 0) return null;

  return (
    <nav
      aria-label="담은 구절 위치"
      className={`ph-no-capture pointer-events-none fixed inset-y-0 right-0 z-20 w-6 transition-[opacity,visibility] duration-200 motion-reduce:transition-none ${
        isReading ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      {marks.map(({ id, label, ratio, end }) => (
        <button
          key={id}
          type="button"
          aria-label={`담은 구절 ${label}로 가기`}
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" })}
          // 누르는 자리는 선 위아래로 6px씩 넉넉하게, 적어도 28px
          style={{
            top: `${((ratio + end) / 2) * 100}%`,
            height: `max(1.75rem, calc(${(end - ratio) * 100}% + 0.75rem))`,
          }}
          className="group pointer-events-auto absolute right-0 flex w-6 -translate-y-1/2 items-center justify-end py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Ribbon />
        </button>
      ))}
    </nav>
  );
};

export default VerseMarks;
