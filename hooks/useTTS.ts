"use client";

import { useState, useEffect, useRef } from "react";
import useUserInfoStore, { NAME_HASH } from "@/stores/userInfoStore";

// 한국어 기본 읽기 속도 추정 (1.0x 기준 초당 약 12~15 글자)
const CHARS_PER_SECOND = 14;

// 브라우저의 speechSynthesis.cancel()을 바꿔 끼운다. 이 파일의 safeCancel로 부를 때만 실제로 멈춘다.
// 다른 코드(라이브러리, 화면 다시 그리기)가 cancel()을 불러 읽기가 갑자기 끊기는 일을 막는다. 한 번만 바꾼다
if (typeof window !== "undefined" && !(window as any)._speechHackApplied) {
  (window as any)._speechHackApplied = true;
  const originalCancel = window.speechSynthesis.cancel.bind(window.speechSynthesis);

  window.speechSynthesis.cancel = function () {
    if ((window as any)._allowSpeechCancel) {
      originalCancel();
      (window as any)._allowSpeechCancel = false;
    } else {
      console.warn("Blocked an unauthorized call to speechSynthesis.cancel()!");
    }
  };
}

// 허락 표시를 켜고 cancel()을 부른다. 바꿔 끼운 cancel이 표시를 보고 진짜로 멈춘 뒤 표시를 끈다
const safeCancel = () => {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    (window as any)._allowSpeechCancel = true;
    window.speechSynthesis.cancel();
  }
};

// 한 번에 읽힐 글 조각과 전체 글에서의 위치(start 이상 end 미만)
interface TTSChunk {
  text: string;
  start: number;
  end: number;
}

// 본문을 소리 내어 읽는다(브라우저 내장 Web Speech API). 재생 상태와 지금 읽는 글자 위치를 함께 돌려준다
export const useTTS = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0); // 0~100(%)
  const [charIndex, setCharIndex] = useState(0); // 지금 읽는 글자 위치. 본문 하이라이트에 쓴다
  const [rate, setRate] = useState(1.0); // 읽기 속도(배속)

  // 시간 관련된 상태
  const [currentTime, setCurrentTime] = useState(0); // 초 단위
  const [totalTime, setTotalTime] = useState(0);     // 초 단위

  // 전체 텍스트 보관
  const fullTextRef = useRef("");
  const chunksRef = useRef<TTSChunk[]>([]); // 부른 쪽이 나눠 준 조각(절 단위 등). 없으면 길이로 자른다
  // 현재 읽고 있는 인덱스 (일시정지 후 속도변경 시 사용)
  const currentIndexRef = useRef(0);
  const currentUtteranceRef = useRef<any>(null); // 지금 읽고 있는 발화 객체
  const lastBoundaryTimeRef = useRef(0); // 마지막으로 단어 경계 이벤트(onboundary)가 온 시각

  useEffect(() => {
    // 안드로이드 크롬 등 비동기로 목소리 목록을 로딩하는 브라우저를 위해 사전 로드
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const loadVoices = () => {
        window.speechSynthesis.getVoices();
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
    return () => {
      // React 18+의 리렌더링 혹은 강제 언마운트-리마운트 사이클에서 
      // TTS가 의도치 않게 취소되는 버그를 막기 위해 언마운트 시 자동 cancel()을 제거합니다.
    };
  }, []);

  // 안드로이드 등에서 onboundary 이벤트가 발생하지 않는 기기를 위한 타이머 폴백
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && !isPaused && totalTime > 0 && fullTextRef.current) {
      interval = setInterval(() => {
        const now = Date.now();
        // 마지막 onboundary 발생 후 1초 이상 지났다면 이벤트를 지원하지 않거나 렉이 걸린 것으로 간주하여 타이머로 대체
        const isBoundaryAlive = now - lastBoundaryTimeRef.current < 1000;
        
        if (isBoundaryAlive) {
          return;
        }

        // 0.1초마다 시간을 0.1초씩 늘리되 전체 시간을 넘지 않게 한다
        setCurrentTime((prev) => {
          const newTime = prev + 0.1;
          const clampedTime = newTime > totalTime ? totalTime : newTime;
          
          const progressPercent = (clampedTime / totalTime) * 100;
          setProgress(progressPercent);
          
          return clampedTime;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, isPaused, totalTime]);

  // 전체 시간 예측 (텍스트 길이 / (기본 초당 글자 수 * 배속))
  const calculateEstimatedTotalTime = (textLen: number, currentRate: number) => {
    return textLen / (CHARS_PER_SECOND * currentRate);
  };

  // 전체 글(text)의 startIndex 글자부터 한 조각을 읽는다. 조각이 끝나면 onend에서 다음 조각을 이어 부른다
  const playFromIndex = (text: string, startIndex: number, currentRate: number, isContinuous = false) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    // iOS 버그: 아무것도 안 하고 있는데 cancel()을 호출하면 다음 speak()가 씹힘
    // isContinuous가 참일 때는 (문장 간 이어서 재생) 이전 문장의 onend 후 진행되므로 불필요한 cancel을 방지해 끊김 버그를 줄입니다.
    if (!isContinuous && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      if (currentUtteranceRef.current) {
        currentUtteranceRef.current._intentToStop = true;
      }
      safeCancel();
    }

    let chunkToPlay: { text: string; start: number; end: number } | null = null;
    let isLastChunk = true;

    // 나눠 준 조각이 있으면 startIndex가 든 조각을 찾아, 그 위치부터 조각 끝까지 읽는다
    if (chunksRef.current && chunksRef.current.length > 0) {
      const chunkIdx = chunksRef.current.findIndex(c => startIndex >= c.start && startIndex < c.end);
      if (chunkIdx !== -1) {
        const originalChunk = chunksRef.current[chunkIdx];
        isLastChunk = chunkIdx === chunksRef.current.length - 1;
        
        let chunkText = originalChunk.text;
        if (startIndex > originalChunk.start) {
          chunkText = chunkText.substring(startIndex - originalChunk.start);
        }
        chunkToPlay = { text: chunkText, start: startIndex, end: originalChunk.end };
      }
    }

    // 나눠 준 조각이 없으면 남은 글을 직접 자른다
    if (!chunkToPlay) {
      const remainingText = text.substring(startIndex);
      if (!remainingText) return;

      // 모바일(특히 안드로이드 크롬)에서 텍스트가 너무 길면(대략 3000자 이상)
      // "synthesis-failed" 에러가 발생하므로 청크(chunk) 단위로 잘라서 읽게 합니다.
      const MAX_LENGTH = 1500;
      let chunkText = remainingText;
      isLastChunk = true;
      
      if (chunkText.length > MAX_LENGTH) {
        isLastChunk = false;
        let splitIndex = MAX_LENGTH;
        // 안전하게 나눌 수 있는 구두점이나 공백을 찾습니다.
        const safeTokens = [". ", "? ", "! ", "\n", ", ", " "];
        for (const token of safeTokens) {
          const lastIndex = chunkText.lastIndexOf(token, MAX_LENGTH);
          if (lastIndex > MAX_LENGTH * 0.5) { // 너무 짧게 잘라지는 것을 방지
            splitIndex = lastIndex + token.length;
            break;
          }
        }
        chunkText = chunkText.substring(0, splitIndex);
      }
      chunkToPlay = { text: chunkText, start: startIndex, end: startIndex + chunkText.length };
    }

    const utterance: any = new SpeechSynthesisUtterance(chunkToPlay.text);
    // 우리가 일부러 멈췄는지 표시. 켜져 있으면 onend/onerror가 이어 읽기나 재시도를 하지 않는다
    utterance._intentToStop = false;
    currentUtteranceRef.current = utterance;

    // 브라우저(특히 Safari/Chrome) GC 버그 완벽 방지: 배열에 담아 영구 참조 유지
    if (typeof window !== "undefined") {
      const globalWindow = window as any;
      if (!globalWindow._speechUtterances) {
        globalWindow._speechUtterances = [];
      }
      globalWindow._speechUtterances.push(utterance);
    }

    utterance.lang = "ko-KR";
    
    // 모바일 환경(특히 iOS Safari)에서는 목소리를 명시적으로 지정하지 않으면 안 읽히는 버그 방지
    const voices = window.speechSynthesis.getVoices();
    const koVoice = voices.find((v) => v.lang === "ko-KR" || v.lang === "ko_KR" || v.name.includes("Korean") || v.name.includes("한국어"));
    if (koVoice) {
      utterance.voice = koVoice;
    }
    
    utterance.rate = currentRate;

    // 전체 예상 시간 계산(조각이 아니라 글 전체 기준)
    const totalEstTime = calculateEstimatedTotalTime(text.length, currentRate);
    setTotalTime(totalEstTime);

    // 읽기 시작: 위치와 진행률을 조각 시작점으로 맞춘다
    utterance.onstart = () => {
      lastBoundaryTimeRef.current = Date.now();
      currentIndexRef.current = startIndex;
      setCharIndex(startIndex);

      if (text.length > 0) {
        const currentProgress = (startIndex / text.length) * 100;
        setProgress(Math.min(currentProgress, 100));
        setCurrentTime((currentProgress / 100) * totalEstTime);
      }
    };

    // 단어를 넘길 때마다 온다. e.charIndex는 조각 안 위치라 startIndex를 더해 전체 글 위치로 바꾼다
    utterance.onboundary = (e: any) => {
      lastBoundaryTimeRef.current = Date.now();
      const globalIndex = startIndex + e.charIndex;
      currentIndexRef.current = globalIndex;
      setCharIndex(globalIndex);

      if (text.length > 0) {
        const currentProgress = (globalIndex / text.length) * 100;
        setProgress(Math.min(currentProgress, 100));
        setCurrentTime((currentProgress / 100) * totalEstTime);
      }
    };

    // 조각을 다 읽었다: 남은 조각이 있으면 이어 읽고, 마지막이면 끝 상태로 바꾼다
    utterance.onend = () => {
      if (utterance._intentToStop) return; // 일부러 멈춘 것이면 아무것도 하지 않는다

      if (!isLastChunk && chunkToPlay) {
        // 다음 청크 이어서 바로 재생
        const nextStartIndex = startIndex + chunkToPlay.text.length;
        currentIndexRef.current = nextStartIndex;
        
        // 안드로이드 크롬의 경우 너무 빠르게 speak()를 연달아 호출하면 무시되는 버그가 있으므로 50ms 여유를 줍니다.
        setTimeout(() => {
          playFromIndex(fullTextRef.current, nextStartIndex, currentRate, true);
        }, 50);
      } else {
        setIsPlaying(false);
        setIsPaused(false);
        setProgress(100);
        setCharIndex(0);
        setCurrentTime(totalEstTime);
        currentIndexRef.current = 0;
      }
    };

    utterance.onerror = (e: SpeechSynthesisErrorEvent) => {
      console.log("TTS Error Event: ", e.error);
      
      // 안드로이드에서 종종 발생하는 구절 쪼개기 에러나 중단 에러 시 자동 재시도
      if (!utterance._intentToStop && (e.error === "canceled" || e.error === "interrupted" || e.error === "synthesis-failed" || e.error === "network")) {
        console.warn("TTS was unexpectedly interrupted! Auto-resuming from index: ", currentIndexRef.current);
        setTimeout(() => {
          playFromIndex(fullTextRef.current, currentIndexRef.current, currentRate, true);
        }, 100);
        return; // 상태 변경 방지
      }

      // 일부러 멈춰서 난 취소·중단은 정상이다. 그 밖의 오류만 재생을 끝낸다
      if (e.error !== "canceled" && e.error !== "interrupted") {
        console.error("TTS Real Error: ", e);
        setIsPlaying(false);
        setIsPaused(false);
      }
    };

    if (typeof window !== "undefined" && window.speechSynthesis) {
      lastBoundaryTimeRef.current = Date.now(); // 재생 시작 시점 초기화
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
      setIsPaused(false);
    }
  };

  // 처음부터 읽기 시작한다. 읽을 수 없는 환경이면 안내하고 false
  const playToRead = (text: string, chunks?: TTSChunk[]): boolean => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      // 카카오톡 인앱 브라우저 감지
      if (ua.includes("kakaotalk")) {
        // 바깥 브라우저는 저장된 이름을 모르므로 이름을 주소에 실어 보낸다
        const { userName } = useUserInfoStore.getState();
        const targetUrl =
          window.location.origin +
          window.location.pathname +
          window.location.search +
          (userName ? "#" + new URLSearchParams({ [NAME_HASH]: userName }) : "");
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
    }

    // 새 글로 바꾸고 위치와 진행률을 처음으로 돌린다
    fullTextRef.current = text;
    chunksRef.current = chunks || [];
    currentIndexRef.current = 0;
    setProgress(0);
    setCharIndex(0);
    setCurrentTime(0);
    playFromIndex(text, 0, rate);
    return true;
  };

  const pause = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  const resume = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  };

  // 완전히 멈추고 처음 상태로 돌린다
  const stop = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    // 일부러 멈춘다고 표시해야 onerror가 재시도하지 않는다
    if (currentUtteranceRef.current) {
      currentUtteranceRef.current._intentToStop = true;
    }
    safeCancel();
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setCharIndex(0);
    setCurrentTime(0);
    currentIndexRef.current = 0;
  };

  // 속도는 읽는 중에 바꿀 수 없어, 읽는 중이면 지금 위치부터 새 속도로 다시 읽는다
  const changeRate = (newRate: number) => {
    setRate(newRate);
    if (isPlaying && !isPaused) {
      playFromIndex(fullTextRef.current, currentIndexRef.current, newRate);
    } else if (fullTextRef.current) {
      // 일시 정지 중인 경우 총 시간 재계산
      setTotalTime(calculateEstimatedTotalTime(fullTextRef.current.length, newRate));
    }
  };

  // 진행 막대를 옮겼을 때: 그 %에 해당하는 글자로 위치를 옮긴다
  const seekTo = (percentage: number) => {
    if (!fullTextRef.current) return;

    // 퍼센트를 글자 수 인덱스로 변환
    const targetIndex = Math.floor((percentage / 100) * fullTextRef.current.length);
    currentIndexRef.current = targetIndex;

    setProgress(percentage);
    setCharIndex(targetIndex);
    setCurrentTime((percentage / 100) * totalTime);

    // 만약 완전히 종료된 상태라면 처음부터가 아닌 해당 위치부터 시작하도록 바로 재생
    if (!isPlaying && !isPaused) {
      playFromIndex(fullTextRef.current, targetIndex, rate);
    } else {
      // 이미 진행중 (또는 일시정지중) 이라면
      if (!isPaused) {
        playFromIndex(fullTextRef.current, targetIndex, rate);
      } else {
        // 일시정지 중이면 재생하지 않고 위치만 변경한 채 멈춰두기 위해 Cancel
        if (currentUtteranceRef.current) {
          currentUtteranceRef.current._intentToStop = true;
        }
        safeCancel();
      }
    }
  };

  return {
    play: playToRead,
    pause,
    resume,
    stop,
    changeRate,
    seekTo,
    isPlaying,
    isPaused,
    progress,
    charIndex,
    rate,
    currentTime,
    totalTime
  };
};
