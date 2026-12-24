"use client";

import { useEffect, useState } from "react";
import { verseKey } from "@/lib/footprints";
import { groupMarks, type MarkGroup } from "./groupMarks";
import { usePlanStore } from "@/stores/planStore";
import { usePickedVersesStore } from "@/stores/pickedVersesStore";
import { useBibleSettingsStore } from "@/stores/bibleSettingsStore";

const MARK_HEIGHT = 28; // 누르는 자리 높이(h-7)

// 화면 끝에 붙은 짧은 세로 선. 형광펜과 같은 색이다.
// 흐리게 하면 안 보이고, 가로로 길면 본문 쪽을 차지해서 폭 4px짜리 세로 선으로 했다.
// 이어서 담은 절이 많으면 그 범위만큼 길어진다(최소 16px).
// 노랑은 흰 바탕과 대비가 거의 없어(1.07:1) 윤곽선 대신 왼쪽에 옅은 그림자를 둔다.
// 모서리는 2px만 굴려 알약처럼 보이지 않게 하고, 누르려 하면 길이는 두고 폭만 넓어진다.
// 움직임 줄이기를 켠 사람에게는 애니메이션 없이 보여 준다(motion-reduce)
export const Ribbon = () => (
  <span
    aria-hidden="true"
    className="block h-full min-h-4 w-1 origin-right rounded-l-sm bg-[var(--app-mark)] shadow-[-1px_0_3px_rgb(0_0_0/0.3)] transition-transform duration-150 group-hover:scale-x-150 group-focus-visible:scale-x-150 group-active:scale-x-150 motion-reduce:transition-none"
  />
);

// 화면 오른쪽 끝(스크롤바 자리)에 담은 구절의 위치를 표시한다. 누르면 그 구절로 간다.
// 휴대폰 스크롤바에는 표시를 넣을 수 없어 따로 겹쳐 그린다
const VerseMarks = () => {
  const { currentPlan } = usePlanStore(); // 지금 보고 있는 날 일정
  const pickedVerses = usePickedVersesStore((state) => state.verses); // 날짜별로 담은 구절
  const [marks, setMarks] = useState<MarkGroup[]>([]); // 그릴 선 목록
  const [isReading, setIsReading] = useState(false); // 화면 가운데에 본문이 있는지
  const showMarks = useBibleSettingsStore((state) => state.showMarks); // 설정에서 표시를 켰는지
  const picked = currentPlan ? pickedVerses[currentPlan.date] : undefined; // 오늘 담은 구절

  // 담은 구절마다 페이지 안 위치를 재서 선 목록을 만든다
  useEffect(() => {
    const update = () => {
      const pageHeight = document.documentElement.scrollHeight; // 페이지 전체 길이
      const found = (picked ?? []).flatMap((ref) => {
        const id = `verse-${verseKey(ref)}`;
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (!rect) return []; // 아직 화면에 그려지지 않은 절은 건너뛴다
        // 절의 가운데가 페이지 맨 위에서 몇 % 지점인지. rect.top은 지금 화면 기준이라 스크롤한 만큼 더한다
        const ratio = (rect.top + window.scrollY + rect.height / 2) / pageHeight;
        return [{ id, label: `${ref.book} ${ref.chapter}:${ref.verse}`, ratio }];
      });
      // 누르는 자리 28px이 페이지의 몇 %인지를 묶는 기준 거리로 쓴다
      setMarks(groupMarks(found, MARK_HEIGHT / window.innerHeight));
    };
    update();
    // 본문을 불러오거나 글자 크기를 바꾸면 페이지 길이가 달라진다
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update); // 화면을 돌리거나 창 크기를 바꿀 때
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [picked]); // 담은 구절이 바뀌면 처음부터 다시 잰다

  // 달력이나 기록을 볼 때는 거슬리지 않게, 화면 한가운데에 본문이 있을 때만 보인다
  useEffect(() => {
    const verses = document.getElementById("verses");
    if (!verses) return;
    const observer = new IntersectionObserver(([entry]) => setIsReading(entry.isIntersecting), {
      rootMargin: "-50% 0px", // 위아래를 반씩 잘라 화면 가운데 한 줄에 걸렸는지만 본다
    });
    observer.observe(verses);
    return () => observer.disconnect();
  }, []);

  // 설정에서 껐거나 담은 구절이 없으면 그리지 않는다
  if (!showMarks || marks.length === 0) return null;

  return (
    // 오른쪽 끝 24px 띠. 띠 자체는 터치를 통과시켜 본문 스크롤을 막지 않고 버튼만 받는다.
    // ph-no-capture: 통계(PostHog)가 이 영역을 기록하지 않게 한다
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
          // 누르면 그 절이 화면 가운데에 오게 부드럽게 이동한다
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" })}
          // 버튼은 끈의 시작과 끝 사이 가운데에 둔다.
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
