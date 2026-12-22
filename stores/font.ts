import { create } from "zustand";
import { persist } from "zustand/middleware";

type FontLevel = {
  level: number; // fontLevels 안의 위치
  fontLevel: string; // 그 위치의 Tailwind 글자 크기 클래스
  setFontLevel: (level: number) => void;
};

// 본문 글자 크기 단계. 작은 것부터
export const fontLevels = [
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
  "text-xl",
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-5xl",
];

export const MAX_FONT_LEVEL = fontLevels.length - 1;

// 본문 글자 크기. 이 기기에 저장해 다음에도 같은 크기로 연다
export const useFontLevel = create<FontLevel>()(
  persist(
    (set) => ({
      level: 3, // 처음엔 text-lg
      fontLevel: fontLevels[3],
      setFontLevel: (level: number) => {
        set(() => {
          const newLevel = Math.max(0, Math.min(level, MAX_FONT_LEVEL)); // level 범위 제한

          return {
            level: newLevel,
            fontLevel: fontLevels[newLevel],
          };
        });
      },
    }),
    {
      name: "fontLevel",
    },
  ),
);
