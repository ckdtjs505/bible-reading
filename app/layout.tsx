import type { Metadata } from "next";
// 색은 sonia-ui 테마가 정한다. 이 앱 CSS가 뒤에 와야 이긴다
import "sonia-ui/themes.css";
import "./globals.css";
import QueryProvider from "@/components/QueryProvider";
import AnalyticsProvider from "@/components/AnalyticsProvider";
import { DEFAULT_FONT, fonts } from "./fonts";
import { DEFAULT_THEME, themes } from "./themes";

export const metadata: Metadata = {
  title: "함온성",
  description: "함께하는 온라인 성경통독",
  openGraph: {
    title: "함온성",
    description: "함께하는 온라인 성경통독",
    type: "website",
    images: [
      {
        url: "https://bible-reading-nu.vercel.app/mainlogo.png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 고른 테마와 글꼴을 그리기 전에 적용한다(깜빡임 방지). 테마 저장 키는 sonia-ui와 같은 "theme"
  const schemes = Object.fromEntries(themes.map(({ id, scheme }) => [id, scheme]));
  const fontIds = fonts.map(({ id }) => id);
  const applySaved = `try{var r=document.documentElement,s=${JSON.stringify(schemes)},t=localStorage.getItem("theme");if(t&&s[t]){r.dataset.theme=t;r.dataset.scheme=s[t]}var f=localStorage.getItem("font");if(${JSON.stringify(fontIds)}.indexOf(f)>=0)r.dataset.font=f}catch(e){}`;

  return (
    // 기기 설정과 상관없이 처음에는 함온성 테마(흰 바탕과 파랑). 바꾸면 성경 설정에서
    <html
      lang="ko"
      data-theme={DEFAULT_THEME}
      data-scheme="light"
      data-font={DEFAULT_FONT}
      className={fonts.map(({ font }) => font.variable).join(" ")}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySaved }} />
      </head>
      <body className="antialiased">
        <QueryProvider>
          <AnalyticsProvider>{children}</AnalyticsProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
