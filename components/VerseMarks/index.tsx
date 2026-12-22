"use client";

import { useEffect, useState } from "react";
import { verseKey } from "@/lib/footprints";
import { groupMarks, type VerseMark } from "@/lib/verseMarks";
import { usePlans } from "@/stores/plan";
import { useReceivedMessages } from "@/stores/todayMessage";
import useVerses from "@/stores/verses";

const MARK_HEIGHT = 28; // 누르는 자리 높이(h-7)

// 책장 옆으로 나온 책갈피. 형광펜과 같은 색이고, 읽는 데 거슬리지 않게 작고 흐리게 두었다가 누르려 할 때 또렷해진다
export const Ribbon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 12"
    className="h-[7px] w-2.5 origin-right opacity-60 transition group-hover:scale-125 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:scale-125 group-active:opacity-100 motion-reduce:transition-none"
  >
    <path d="M17 .5H.5L5 6 .5 11.5H17" fill="var(--app-mark)" stroke="rgb(0 0 0 / 0.15)" strokeLinejoin="round" />
  </svg>
);

// 화면 오른쪽 끝(스크롤바 자리)에 담은 구절의 위치를 표시한다. 누르면 그 구절로 간다.
// 휴대폰 스크롤바에는 표시를 넣을 수 없어 따로 겹쳐 그린다
const VerseMarks = () => {
  const { currentPlan } = usePlans();
  const messages = useReceivedMessages((state) => state.messages);
  const [marks, setMarks] = useState<VerseMark[]>([]);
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
      {marks.map(({ id, label, ratio }) => (
        <button
          key={id}
          type="button"
          aria-label={`담은 구절 ${label}로 가기`}
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" })}
          style={{ top: `${ratio * 100}%` }}
          className="group pointer-events-auto absolute right-0 flex h-7 w-6 -translate-y-1/2 items-center justify-end focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Ribbon />
        </button>
      ))}
    </nav>
  );
};

export default VerseMarks;
