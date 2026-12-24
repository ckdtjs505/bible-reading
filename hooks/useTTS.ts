"use client";

import { useState, useEffect, useRef } from "react";
import { useUserNameStore, NAME_HASH } from "@/stores/userNameStore";

// 한국어 기본 읽기 속도 추정 (1.0x 기준 초당 약 12~15 글자)
const CHARS_PER_SECOND = 14;

// 한 번에 읽힐 글 조각(책 이름, 절)과 전체 글에서의 자리(start 이상 end 미만).
// 글이 길면 안드로이드 크롬이 synthesis-failed 오류를 내므로 조각으로 나눠 받는다
export type SpeechChunk = { text: string; start: number; end: number };

// 이 브라우저에서 소리 내어 읽을 수 있는지. 없으면 안내하고 false
const checkSpeech = () => {
  if (navigator.userAgent.toLowerCase().includes("kakaotalk")) {
    // 바깥 브라우저는 저장된 이름을 모르므로 이름을 주소에 실어 보낸다
    const { userName } = useUserNameStore.getState();
    const { origin, pathname, search } = window.location;
    const targetUrl = origin + pathname + search + (userName ? "#" + new URLSearchParams({ [NAME_HASH]: userName }) : "");
    alert(
      "카카오톡 안에서는 듣기가 되지 않아요. 크롬·사파리로 옮겨 갑니다.\n이름은 그대로 옮겨 가지만, 쓰던 기도는 옮겨 가지 않아요.",
    );
    // 카카오톡이 지금 주소를 바깥 브라우저로 열게 하는 주소
    window.location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(targetUrl);
    return false;
  }
  if (!window.speechSynthesis) {
    alert("현재 사용중인 브라우저는 음성 읽기 기능을 지원하지 않습니다. 크롬이나 사파리를 이용해주세요.");
    return false;
  }
  return true;
};

// 아이폰은 목소리를 정해 주지 않으면 안 읽을 때가 있어 한국어 목소리를 찾는다
const findKoreanVoice = () =>
  window.speechSynthesis
    .getVoices()
    .find(({ lang, name }) => lang === "ko-KR" || lang === "ko_KR" || name.includes("Korean") || name.includes("한국어"));

// 본문을 소리 내어 읽는다(브라우저 내장 Web Speech API). 재생 상태와 지금 읽는 글자 위치를 함께 돌려준다.
// 일시정지는 브라우저의 pause()를 쓰지 않고, 읽기를 멈춘 뒤 기억해 둔 위치부터 다시 읽는다.
// 그래야 멈춘 사이에 바꾼 위치와 속도가 그대로 쓰인다
export const useTTS = () => {
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [rate, setRate] = useState(1.0); // 읽기 속도(배속)
  const [length, setLength] = useState(0); // 전체 글자 수
  const [charIndex, setCharIndex] = useState(0); // 지금 읽는 글자 위치. 본문 하이라이트에 쓴다
  const [position, setPosition] = useState(0); // 진행 막대와 시간에 쓰는 글자 위치. 어림해 앞서갈 수 있다

  const chunksRef = useRef<SpeechChunk[]>([]);
  const indexRef = useRef(0); // 다시 읽기 시작할 글자 위치
  // 지금 읽는 발화. 멈추면 비워서, 멈춘 발화의 늦은 이벤트를 걸러 낸다.
  // 읽는 동안 붙잡고 있어야 브라우저가 발화를 메모리에서 지워 이벤트가 끊기는 일도 막는다
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lastEventRef = useRef(0); // 읽는 위치를 마지막으로 전해 받은 시각

  // 안드로이드 크롬은 목소리 목록을 늦게 준다. 미리 한 번 불러 둔다
  useEffect(() => {
    window.speechSynthesis?.getVoices();
  }, []);

  // 안드로이드처럼 읽는 위치를 알려 주지 않는 기기에서는 0.1초마다 시간으로 어림해 막대를 움직인다
  useEffect(() => {
    if (status !== "playing") return;
    const timer = setInterval(() => {
      if (Date.now() - lastEventRef.current < 1000) return; // 위치를 잘 전해 받고 있다
      setPosition((prev) => Math.min(prev + CHARS_PER_SECOND * rate * 0.1, length));
    }, 100);
    return () => clearInterval(timer);
  }, [status, rate, length]);

  const moveTo = (index: number) => {
    lastEventRef.current = Date.now();
    indexRef.current = index;
    setCharIndex(index);
    setPosition(index);
  };

  const silence = () => {
    const synth = window.speechSynthesis;
    const isBusy = utteranceRef.current || synth?.speaking || synth?.pending;
    utteranceRef.current = null;
    // 아이폰은 읽지 않을 때 cancel()을 부르면 다음 speak()를 무시한다
    if (isBusy) synth?.cancel();
  };

  // index 글자부터 그 조각 끝까지 읽고, 끝나면 다음 조각을 이어 읽는다
  const speakFrom = (index: number, speed: number) => {
    const chunk = chunksRef.current.find(({ end }) => index < end);
    // 다 읽었다. 막대는 끝에 두고, 다시 재생하면 처음부터 읽는다
    if (!chunk) {
      utteranceRef.current = null;
      moveTo(0);
      setPosition(index);
      setStatus("idle");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunk.text.slice(index - chunk.start));
    utterance.lang = "ko-KR";
    utterance.voice = findKoreanVoice() ?? null;
    utterance.rate = speed;
    utteranceRef.current = utterance;

    const isStale = () => utteranceRef.current !== utterance; // 그사이 멈췄거나 다른 곳을 읽는지
    const continueFrom = (next: number, delay: number) =>
      setTimeout(() => {
        if (!isStale()) speakFrom(next, speed);
      }, delay);

    // 단어를 넘길 때마다 온다. e.charIndex는 조각 안 위치라 index를 더한다
    utterance.onboundary = (e) => {
      if (!isStale()) moveTo(index + e.charIndex);
    };
    // 안드로이드 크롬은 speak()를 너무 빨리 이어 부르면 무시하므로 50ms 쉰다
    utterance.onend = () => {
      if (isStale()) return;
      indexRef.current = chunk.end;
      continueFrom(chunk.end, 50);
    };
    utterance.onerror = (e) => {
      if (isStale()) return;
      // 안드로이드에서 가끔 저절로 끊긴다. 읽던 곳부터 다시 읽는다
      if (["canceled", "interrupted", "synthesis-failed", "network"].includes(e.error)) {
        continueFrom(indexRef.current, 100);
        return;
      }
      console.error("TTS 오류:", e.error);
      utteranceRef.current = null;
      setStatus("idle");
    };

    moveTo(index);
    setStatus("playing");
    window.speechSynthesis.speak(utterance);
  };

  // 읽던 것을 멈추고 index부터 새로 읽는다
  const restartFrom = (index: number, speed = rate) => {
    silence();
    speakFrom(index, speed);
  };

  // 처음부터 읽는다. 읽을 수 없는 환경이면 안내하고 false
  const play = (chunks: SpeechChunk[]) => {
    if (!checkSpeech()) return false;
    chunksRef.current = chunks;
    setLength(chunks.at(-1)?.end ?? 0);
    restartFrom(0);
    return true;
  };

  const pause = () => {
    silence();
    setStatus("paused");
  };

  const resume = () => restartFrom(indexRef.current);

  // 완전히 멈추고 처음 상태로 돌린다
  const stop = () => {
    silence();
    moveTo(0);
    setStatus("idle");
  };

  // 읽는 중인 발화의 속도는 바꿀 수 없어, 지금 위치부터 새 속도로 다시 읽는다
  const changeRate = (newRate: number) => {
    setRate(newRate);
    if (status === "playing") restartFrom(indexRef.current, newRate);
  };

  // 진행 막대를 옮겼을 때(0~100%). 일시정지 중이면 위치만 옮긴다
  const seekTo = (percentage: number) => {
    const index = Math.floor((percentage / 100) * length);
    if (status === "paused") moveTo(index);
    else restartFrom(index);
  };

  const charsPerSecond = CHARS_PER_SECOND * rate;
  return {
    play,
    pause,
    resume,
    stop,
    changeRate,
    seekTo,
    isPlaying: status !== "idle", // 일시정지 중에도 true
    isPaused: status === "paused",
    progress: length ? (position / length) * 100 : 0, // 0~100(%)
    charIndex,
    rate,
    currentTime: position / charsPerSecond, // 초
    totalTime: length / charsPerSecond, // 초
  };
};
