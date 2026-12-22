"use client";

import { useTTS } from "@/hooks/useTTS";
import { useState } from "react";

interface TTSPlayerProps {
  tts: ReturnType<typeof useTTS>; // 본문(Verses)에서 만든 읽기 상태와 조작 함수
  onClose: () => void;
}

// 초 → "03:07"
const formatTime = (seconds: number) => {
  if (!seconds || isNaN(seconds)) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

// '듣기'를 누르면 화면 아래에 뜨는 재생기: 진행 막대, 속도, 재생/일시정지, 끝내기
export default function TTSPlayer({ tts, onClose }: TTSPlayerProps) {
  const { 
    isPlaying, isPaused, progress, rate, 
    currentTime, totalTime,
    resume, pause, stop, changeRate, seekTo 
  } = tts;

  // 막대를 끄는 동안의 위치. 끄는 중에는 읽기 위치를 옮기지 않고 막대만 움직인다
  const [localProgress, setLocalProgress] = useState<number | null>(null);

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalProgress(Number(e.target.value));
  };

  // 손을 떼면(또는 키를 떼면) 그 위치로 옮겨 읽는다
  const handleSeekEnd = () => {
    if (localProgress !== null) {
      seekTo(localProgress);
      setLocalProgress(null);
    }
  };

  const displayProgress = localProgress !== null ? localProgress : (progress || 0); // 끄는 중이면 손 위치, 아니면 읽는 위치

  return (
    <div
      role="region"
      aria-label="말씀 듣기"
      className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-3xl border border-border bg-surface px-4 pb-4 pt-3 shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300"
    >
      {/* 진행 막대와 시간 */}
      <div className="mb-1">
        <div className="flex items-center justify-between px-1 text-xs font-medium text-muted">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(totalTime)}</span>
        </div>

        {/* 보이는 막대는 6px로 두고 누르는 높이를 44px로 확보한다 */}
        <input
          type="range"
          min="0"
          max="100"
          aria-label="듣는 위치"
          value={displayProgress}
          onChange={handleSeekChange}
          onMouseUp={handleSeekEnd}
          onTouchEnd={handleSeekEnd}
          onKeyUp={handleSeekEnd}
          className="block h-11 w-full cursor-pointer appearance-none rounded-md bg-transparent accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          // 읽은 만큼은 파랗게, 남은 부분은 회색으로 칠한 6px 띠
          style={{
            backgroundImage: `linear-gradient(to right, var(--color-primary) ${displayProgress}%, var(--color-surface-muted) ${displayProgress}%)`,
            backgroundSize: "100% 6px",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        {/* 재생 속도 */}
        <div className="flex shrink-0 rounded-xl bg-surface-muted p-1">
          {[1.0, 1.2, 1.5].map((speed) => (
            <button
              key={speed}
              type="button"
              aria-label={`속도 ${speed}배`}
              aria-pressed={rate === speed}
              onClick={() => changeRate(speed)}
              className={`min-h-11 min-w-11 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                rate === speed
                  ? "bg-surface text-primary shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              x{speed}
            </button>
          ))}
        </div>

        {/* 재생·끝내기 */}
        <div className="flex shrink-0 items-center gap-2">
          {/* 멈춰 있으면 재생 버튼, 읽는 중이면 일시정지 버튼 */}
          {(!isPlaying || isPaused) ? (
            <button
              type="button"
              onClick={resume}
              className="rounded-full bg-primary-soft p-3 text-primary transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              title="재생"
              aria-label="재생"
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="rounded-full bg-primary-soft p-3 text-primary transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              title="일시정지"
              aria-label="일시정지"
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={() => { stop(); onClose(); }} // 읽기를 멈추고 재생기를 닫는다
            className="rounded-full bg-surface-muted p-3 text-muted transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            title="듣기 끝내기"
            aria-label="듣기 끝내기"
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
              <path fillRule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
