"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDailyVerse, type DailyVerseData } from "@/hooks/useDailyVerse";
import { useFontLevel } from "@/stores/font";
import { usePlans } from "@/stores/plan";
import { usePickedVerses } from "@/stores/pickedVerses";
import useStore from "@/hooks/useStore";
import useBibleSettings from "@/stores/bibleSettings";
import { useTTS } from "@/hooks/useTTS";
import TTSPlayer from "./TTSPlayer";
import LoadError from "@/components/LoadError";
import { VersesSkeleton } from "@/components/Skeletons";
import BibleSettingsDialog from "@/components/dialogs/BibleSettingsDialog";
import useUserInfo from "@/stores/userInfo";
import { fetchMyWords } from "@/lib/records-api";
import { cleanBook } from "@/lib/planText";
import { dayRecordVerses, findFootprints, verseKey as toVerseKey } from "@/lib/footprints";

// 글 안에서의 자리: start 이상 end 미만 글자
type Bounds = { start: number; end: number };

// 듣기로 읽을 글. 책 이름과 절마다 한 조각이고, verseBounds는 절이 전체 글에서 차지하는 자리다
const buildSpeech = (content: DailyVerseData[]) => {
  let text = "";
  const chunks: (Bounds & { text: string })[] = [];
  const verseBounds = new Map<string, Bounds>();
  // 글 끝에 조각을 붙이고 그 조각의 자리를 돌려준다
  const add = (chunk: string): Bounds => {
    const bounds = { start: text.length, end: text.length + chunk.length };
    chunks.push({ text: chunk, ...bounds });
    text += chunk;
    return bounds;
  };

  content.forEach(({ book, verses }, bookIndex) => {
    add(`${cleanBook(book)}. `);
    verses.forEach(({ chapter, verse, message }, i) => {
      const isLast = bookIndex === content.length - 1 && i === verses.length - 1; // 맨 끝 절 뒤에는 띄어쓰기를 붙이지 않는다
      verseBounds.set(toVerseKey({ book, chapter, verse }), add(`${message}${isLast ? "" : " "}`));
    });
  });
  return { text, chunks, verseBounds };
};

// 그날 본문. 절을 누르면 담기고, '듣기'로 소리 내어 읽는다
const Verses = () => {
  const fontLevel = useStore(useFontLevel, (state) => state.fontLevel); // 글자 크기 클래스
  // 고른 번역본. 일정을 받은 뒤 브라우저에서만 그려지므로 바로 읽는다. useStore를 거치면 처음에 비어 다른 번역본을 부를 수 있다
  const bible = useBibleSettings((state) => state.bible);
  const [showSettings, setShowSettings] = useState(false); // 성경 설정 창
  const { currentPlan } = usePlans();

  const { data: content = [], isLoading, isLoadingError, refetch } = useDailyVerse(
    currentPlan,
    bible
  );

  const tts = useTTS();
  const [showTTS, setShowTTS] = useState(false); // 아래 재생기를 띄울지
  const [verseIndexMap, setVerseIndexMap] = useState<Map<string, Bounds>>(new Map()); // 절 → 읽을 글 안의 자리
  const activeVerseIdRef = useRef<string | null>(null); // 마지막으로 스크롤해 간 절. 같은 절에서 거듭 스크롤하지 않게

  // 날짜(currentPlan)나 성경 버전이 바뀔 때 기존 TTS 재생을 취소하고 컨트롤 바를 숨김처리합니다.
  useEffect(() => {
    tts.stop();
    setShowTTS(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPlan?.date, bible]);

  // 읽는 위치가 다른 절로 넘어가면 그 절을 화면 가운데로 데려온다
  useEffect(() => {
    if (!tts.isPlaying) return;

    let foundId = null;
    for (const [key, bounds] of verseIndexMap.entries()) {
      if (tts.charIndex >= bounds.start && tts.charIndex < bounds.end) {
        foundId = `verse-${key}`;
        break;
      }
    }

    if (foundId && foundId !== activeVerseIdRef.current) {
      activeVerseIdRef.current = foundId;
      const el = document.getElementById(foundId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [tts.charIndex, tts.isPlaying, verseIndexMap]);

  const pickedVerses = useStore(usePickedVerses, (state) => state.verses); // 날짜별로 담은 구절
  const { addVerse, removeVerse } = usePickedVerses();

  // 서버에 저장한 내 말씀. 못 불러오면 하이라이트·발자국만 빠지고 본문은 그대로 보인다
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const pickedHydrated = usePickedVerses((state) => state._hasHydrated);
  const { data: myWords } = useQuery({
    queryKey: ["myWords", userName],
    queryFn: () => fetchMyWords(userName),
    enabled: !!userName,
  });
  const planYear = currentPlan?.date.split("-")[0] ?? "";
  // 저장된 설정을 읽기 전에는 켜진 것으로 본다
  const showFootprints = useStore(useBibleSettings, (state) => state.showFootprints) !== false;

  // 올해 그날 담아 저장한 구절을 하이라이트로 가져온다. 이 기기에서 그날을 이미 만졌으면 그대로 둔다
  useEffect(() => {
    if (!currentPlan || !myWords || !pickedHydrated) return;
    if (usePickedVerses.getState().verses[currentPlan.date]) return;
    for (const { book, chapter, verse, content } of dayRecordVerses(myWords, planYear, currentPlan.index)) {
      addVerse(currentPlan.date, { book, chapter, verse, content });
    }
  }, [currentPlan, planYear, myWords, pickedHydrated, addVerse]);

  // 지난해 담았던 구절은 발자국으로
  const footprints = useMemo(
    () =>
      findFootprints(
        showFootprints ? (myWords ?? []) : [],
        content.flatMap(({ book, verses }) => (verses ?? []).map(({ chapter, verse }) => ({ book, chapter, verse }))),
        planYear,
      ),
    [myWords, content, planYear, showFootprints],
  );

  // 오늘 분량을 고르기 전이거나 본문을 받는 중이면 자리표시
  if (currentPlan === undefined || isLoading) return <VersesSkeleton />;

  if (!currentPlan || currentPlan.index === "-1") {
    return null; // 안내는 맨 위 Header가 한다
  }

  if (isLoadingError) return <LoadError message="말씀을 불러오지 못했어요" onRetry={refetch} />;

  // 번역본·글자 크기처럼 한 번 정하면 잘 안 바꾸는 설정은 성경 설정 창에 모은다. 첫 책 제목 줄 오른쪽에 둔다
  const controls = (
      <div className="flex shrink-0 items-center gap-1.5 text-base font-normal">
        <button
          className="min-h-11 rounded-md bg-surface-muted px-3 text-muted transition hover:opacity-80"
          onClick={() => setShowSettings(true)}
          aria-label="성경 설정"
        >
          ⚙️ 설정
        </button>

        {/* 재생/중지 버튼 그룹 */}
        <div id="tts" className="flex shrink-0">
          <button
            className="btn cursor-pointer min-h-11 px-3 border border-primary bg-primary-soft text-base font-bold text-primary flex items-center justify-center hover:opacity-80 transition rounded-md"
            // 읽는 중이면 멈추고, 아니면 본문 전체를 글 하나로 만들어 읽기 시작한다
            onClick={() => {
              if (tts.isPlaying) {
                tts.stop();
                setShowTTS(false);
              } else {
                if (!content || content.length === 0) return;
                const { text, chunks, verseBounds } = buildSpeech(content);
                setVerseIndexMap(verseBounds);
                if (tts.play(text, chunks)) setShowTTS(true);
              }
            }}
            title={tts.isPlaying ? "듣기 중지" : "말씀 듣기"}
            aria-label={tts.isPlaying ? "듣기 중지" : "말씀 듣기"}
          >
            {tts.isPlaying ? "⏹️ 중지" : "🔊 듣기"}
          </button>
        </div>
      </div>
  );

  return (
    <div className="p-4 text-2xl">
      <div className={`bible-text ${fontLevel}`}>
        {content.map(({ book, verses }, idx) => {
            return (
              <div key={idx} className={idx > 0 ? "mt-[2.5em]" : ""}>
                <div className="flex items-center justify-between gap-2 font-bold">
                  {/* 글자를 키워도 버튼 옆에서 책 이름이 꺾이지 않게 크기를 묶는다 */}
                  <h2 className="text-[length:min(1.2em,1.5rem)] leading-snug">{cleanBook(book)}</h2>
                  {idx === 0 && controls}
                </div>
                {idx === 0 && (
                  <p className="mt-1 text-sm text-muted">
                    마음에 닿은 구절을 누르면 아래 기록에 담겨요.
                  </p>
                )}
                {verses?.map(({ chapter, verse, message }, index) => {
                  const verseKey = toVerseKey({ book, chapter, verse });
                  const bounds = verseIndexMap.get(verseKey);
                  // 지금 소리 내어 읽는 절인지(밑줄과 옅은 배경)
                  const isReading =
                    tts.isPlaying &&
                    bounds &&
                    tts.charIndex >= bounds.start &&
                    tts.charIndex < bounds.end;
                  // 그날 담은 구절인지(노란 형광펜)
                  const isSelected = Boolean(
                    pickedVerses?.[currentPlan.date]?.some(
                      (msg) => msg.book === book && msg.chapter === chapter && msg.verse === verse,
                    ),
                  );
                  // 누르면 담고, 다시 누르면 뺀다
                  const toggle = () => {
                    if (isSelected) removeVerse(currentPlan.date, { book, chapter, verse });
                    else addVerse(currentPlan.date, { book, chapter, verse, content: message || "" });
                  };
                  const footprint = footprints.get(verseKey); // 작년에 담았던 절이면 점선 밑줄

                  return (
                    <div key={index}>
                      {/* 장이 바뀌는 첫 절 위에 "3장"(시편은 "3편") 제목 */}
                      {chapter !== verses[index - 1]?.chapter && (
                        <h3 className={`mb-[0.5em] font-bold ${index === 0 ? "mt-[0.75em]" : "mt-[2em]"}`}>
                          {chapter}
                          {book === "시편" ? "편" : "장"}
                        </h3>
                      )}
                      <div className="mb-[1.3em]">
                        <span
                          id={`verse-${verseKey}`} // 책갈피 표시와 듣기 스크롤이 이 id로 절을 찾는다
                          role="button"
                          tabIndex={0}
                          aria-pressed={isSelected}
                          className={`
                            cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
                            ${isSelected ? "select" : ""}
                            ${isReading ? "underline decoration-primary decoration-2 underline-offset-4 bg-primary-soft transition-colors" : footprint ? "underline decoration-dotted decoration-primary decoration-2 underline-offset-[0.3em]" : ""}
                          `}
                          onClick={toggle}
                          onKeyDown={(e) => {
                            // 키보드로도 구절을 담고 뺄 수 있게 한다. 스페이스바는 화면이 내려가지 않게 막는다
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggle();
                            }
                          }}
                        >
                          <span className="verse-number">{verse}</span>
                          {message}
                        </span>
                        {/* 골라도 문구를 바꾸거나 숨기지 않는다. 줄이 생기고 사라지면 아래 본문이 움찔거린다 */}
                        {footprint?.label && (
                          <p role="status" className="ph-no-capture mt-1 text-[0.7em] leading-snug text-primary">
                            {footprint.year}년 {footprint.month}월의 나도 여기 머물렀어요
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
      </div>

      {/* 읽는 중에는 번역본을 바꾸지 못하게 잠근다 */}
      <BibleSettingsDialog open={showSettings} onClose={() => setShowSettings(false)} bibleLocked={tts.isPlaying} />

      {showTTS && (
        <TTSPlayer tts={tts} onClose={() => setShowTTS(false)} />
      )}
    </div>
  );
};

export default Verses;
