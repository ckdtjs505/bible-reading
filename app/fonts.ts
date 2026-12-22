import { Gowun_Batang, Hahmlet, Nanum_Myeongjo, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";

// 성경 설정에서 고르는 글꼴. 기본(함렛)만 미리 받고, 나머지는 고른 사람만 내려받는다
const hahmlet = Hahmlet({ subsets: ["latin"], weight: "variable", variable: "--font-hahmlet" });
const gowunBatang = Gowun_Batang({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-gowun-batang", preload: false });
const nanumMyeongjo = Nanum_Myeongjo({ subsets: ["latin"], weight: ["400", "700", "800"], variable: "--font-nanum-myeongjo", preload: false });
const notoSerif = Noto_Serif_KR({ subsets: ["latin"], weight: "variable", variable: "--font-noto-serif", preload: false });
const notoSans = Noto_Sans_KR({ subsets: ["latin"], weight: "variable", variable: "--font-noto-sans", preload: false });

export const DEFAULT_FONT = "hahmlet";

// id는 <html data-font>와 localStorage에 저장하는 값, name은 설정 창에 보이는 이름
export const fonts = [
  { id: "hahmlet", name: "함렛", font: hahmlet },
  { id: "gowunBatang", name: "고운바탕", font: gowunBatang },
  { id: "nanumMyeongjo", name: "나눔명조", font: nanumMyeongjo },
  { id: "notoSerif", name: "본명조", font: notoSerif },
  { id: "notoSans", name: "본고딕", font: notoSans },
];
