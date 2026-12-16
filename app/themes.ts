import allThemes from "sonia-ui/themes.json";

// sonia-ui 테마 가운데 말씀 읽기에 맞는 셋만 쓴다: 흰 종이(기본), 오래 읽어도 눈이 편한 종이, 밤에 읽기
const READING_THEMES = ["hamonseong", "sepia", "dark"];

export const DEFAULT_THEME = "hamonseong";
export const themes = READING_THEMES.map((id) => allThemes.find((t) => t.id === id)!);
