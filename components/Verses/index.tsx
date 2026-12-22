"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDailyVerse, type DailyVerseData } from "@/hooks/useDailyVerse";
import { useFontLevel } from "@/stores/font";
import { usePlans } from "@/stores/plan";
import { useReceivedMessages } from "@/stores/todayMessage";
import useStore from "@/hooks/useStore";
import useVerses from "@/stores/verses";
import { useTTS } from "@/hooks/useTTS";
import TTSPlayer from "./TTSPlayer";
import LoadError from "@/components/LoadError";
import { VersesSkeleton } from "@/components/Skeletons";
import BibleSettingsDialog from "@/components/dialogs/BibleSettingsDialog";
import useUserInfo from "@/stores/userInfo";
import { fetchMyWords, fetchSharedVerses } from "@/lib/records-api";
import { cleanBook } from "@/lib/planText";
import { dayRecordVerses, findFootprints, verseKey as toVerseKey } from "@/lib/footprints";

type Bounds = { start: number; end: number };

// 듣기로 읽을 글. 책 이름과 절마다 한 조각이고, verseBounds는 절이 전체 글에서 차지하는 자리다
const buildSpeech = (content: DailyVerseData[]) => {
  let text = "";
  const chunks: (Bounds & { text: string })[] = [];
  const verseBounds = new Map<string, Bounds>();
  const add = (chunk: string): Bounds => {
    const bounds = { start: text.length, end: text.length + chunk.length };
    chunks.push({ text: chunk, ...bounds });
    text += chunk;
    return bounds;
  };

  content.forEach(({ book, verses }, bookIndex) => {
    add(`${cleanBook(book)}. `);
    verses.forEach(({ chapter, verse, message }, i) => {
      const isLast = bookIndex === content.length - 1 && i === verses.length - 1;
      verseBounds.set(toVerseKey({ book, chapter, verse }), add(`${message}${isLast ? "" : " "}`));
    });
  });
  return { text, chunks, verseBounds };
};

const Verses = () => {
  const fontLevel = useStore(useFontLevel, (state) => state.fontLevel);
  const bible = useStore(useVerses, (state) => state.bible);
  const [showSettings, setShowSettings] = useState(false);
  const { currentPlan } = usePlans();

  const { data: content = [], isLoading, isLoadingError, refetch } = useDailyVerse(
    currentPlan,
    bible || "revised"
  );

  const tts = useTTS();
  const [showTTS, setShowTTS] = useState(false);
  const [verseIndexMap, setVerseIndexMap] = useState<Map<string, Bounds>>(new Map());
  const activeVerseIdRef = useRef<string | null>(null);

  // 날짜(currentPlan)나 성경 버전이 바뀔 때 기존 TTS 재생을 취소하고 컨트롤 바를 숨김처리합니다.
  useEffect(() => {
    tts.stop();
    setShowTTS(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPlan?.date, bible]);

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

  const messages = useStore(useReceivedMessages, (state) => state.messages);
  const { addMessage, removeMessage } = useReceivedMessages();

  // 서버에 저장한 내 말씀. 못 불러오면 하이라이트·발자국만 빠지고 본문은 그대로 보인다
  const userName = useStore(useUserInfo, (state) => state.userName) || "";
  const messagesHydrated = useReceivedMessages((state) => state._hasHydrated);
  const { data: myWords } = useQuery({
    queryKey: ["myWords", userName],
    queryFn: () => fetchMyWords(userName),
    enabled: !!userName,
  });
  const planYear = currentPlan?.date.split("-")[0] ?? "";
  // 저장된 설정을 읽기 전에는 켜진 것으로 본다
  const showShared = useStore(useVerses, (state) => state.showShared) !== false;
  const showFootprints = useStore(useVerses, (state) => state.showFootprints) !== false;

  // 올해 그날 담아 저장한 구절을 하이라이트로 가져온다. 이 기기에서 그날을 이미 만졌으면 그대로 둔다
  useEffect(() => {
    if (!currentPlan || !myWords || !messagesHydrated) return;
    if (useReceivedMessages.getState().messages[currentPlan.date]) return;
    for (const { book, chapter, verse, content } of dayRecordVerses(myWords, planYear, currentPlan.index)) {
      addMessage(currentPlan.date, { book, chapter, verse, content });
    }
  }, [currentPlan, planYear, myWords, messagesHydrated, addMessage]);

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

  // 함께 머문 말씀: 그날 분량의 절마다 담은 사람 수. 내가 담은 절 아래에 보여 준다
  const { data: sharedVerses } = useQuery({
    queryKey: ["sharedVerse", planYear, currentPlan?.index],
    queryFn: () => fetchSharedVerses(planYear, currentPlan!.index),
    enabled: showShared && !!currentPlan && currentPlan.index !== "-1",
    staleTime: 5 * 60 * 1000,
  });
  const shared = new Map((showShared ? (sharedVerses ?? []) : []).map((v) => [toVerseKey(v), v.count]));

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
                  const isReading =
                    tts.isPlaying &&
                    bounds &&
                    tts.charIndex >= bounds.start &&
                    tts.charIndex < bounds.end;
                  const isPicked = (c: number, v: number) =>
                    Boolean(messages?.[currentPlan.date]?.some((msg) => msg.book === book && msg.chapter === c && msg.verse === v));
                  const isSelected = isPicked(chapter, verse);
                  const toggle = () => {
                    if (isSelected) removeMessage(currentPlan.date, { book, chapter, verse });
                    else addMessage(currentPlan.date, { book, chapter, verse, content: message || "" });
                  };
                  const footprint = footprints.get(verseKey);
                  // 4~6절처럼 이어 담은 절은 마지막 절 아래에만 한 번, 그 가운데 가장 큰 사람 수로 보인다
                  const next = verses[index + 1];
                  let sharedCount = 0;
                  if (isSelected && !(next && isPicked(next.chapter, next.verse))) {
                    for (let i = index; i >= 0 && isPicked(verses[i].chapter, verses[i].verse); i--) {
                      const key = toVerseKey({ book, chapter: verses[i].chapter, verse: verses[i].verse });
                      sharedCount = Math.max(sharedCount, shared.get(key) ?? 0);
                    }
                  }

                  return (
                    <div key={index}>
                      {chapter !== verses[index - 1]?.chapter && (
                        <h3 className={`mb-[0.5em] font-bold ${index === 0 ? "mt-[0.75em]" : "mt-[2em]"}`}>
                          {chapter}
                          {book === "시편" ? "편" : "장"}
                        </h3>
                      )}
                      <div className="relative mb-[1.3em]">
                        <span
                          id={`verse-${verseKey}`}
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
                        {footprint && (isSelected || footprint.label) && (
                          <p role="status" className="ph-no-capture mt-1 text-[0.7em] leading-snug text-primary">
                            {isSelected
                              ? `${footprint.year}년 ${footprint.month}월에도, 오늘도 같은 말씀을 담으셨어요.`
                              : `${footprint.year}년 ${footprint.month}월의 나도 여기 머물렀어요`}
                          </p>
                        )}
                        {sharedCount > 0 && (
                          // 절 사이 빈 자리에 겹쳐 놓아 누를 때 아래 절이 밀리지 않게 한다
                          <p role="status" className="absolute left-0 top-full mt-0.5 text-[length:min(0.7em,1.25rem)] leading-snug text-muted">
                            {sharedCount}명이 이 말씀에 머물렀어요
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

      <BibleSettingsDialog open={showSettings} onClose={() => setShowSettings(false)} bibleLocked={tts.isPlaying} />

      {showTTS && (
        <TTSPlayer tts={tts} onClose={() => setShowTTS(false)} />
      )}
    </div>
  );
};

export default Verses;
