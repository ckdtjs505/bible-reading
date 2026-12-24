import { create } from "zustand";
import { persist } from "zustand/middleware";

// 번역본: 개역개정, 우리말, 새한글
export type Bible = "revised" | "woorimal" | "newHangul";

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

interface BibleSettingsState {
  bible: Bible;
  fontLevel: number; // 글자 크기. fontLevels 안의 위치
  // 본문에 함께 머문 사람 수, 지난해 내 발자국, 담은 구절 책갈피를 보일지. 원치 않으면 성경 설정에서 끈다
  showShared: boolean;
  showFootprints: boolean;
  showMarks: boolean;
  // 열 때 오늘 진행한 인원을 잠깐 띄울지. 같은 설정 창에서 끈다
  showTodayCount: boolean;
}

// 성경 설정 창에서 고르는 값. 이 기기에 저장한다
const useBibleSettingsStore = create<BibleSettingsState>()(
  persist(
    (): BibleSettingsState => ({
      bible: "woorimal", // 처음엔 우리말 성경
      fontLevel: 3, // 처음엔 text-lg
      // 처음엔 모두 켜 둔다
      showShared: true,
      showFootprints: true,
      showMarks: true,
      showTodayCount: true,
    }),
    {
      name: "bibleSettings",
    },
  ),
);
export default useBibleSettingsStore;
