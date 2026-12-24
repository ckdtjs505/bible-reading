# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

함온성(함께읽는 온라인 성경일독)은 교회 공동체가 같은 일정으로 성경을 함께 읽는 사이트다. Next.js 15(App Router, React 19)로 만들었고 Vercel에 배포한다. 제품 맥락, 사용자, 원칙은 `PRODUCT.md`에 있다.

## 명령어

- `npm run dev`: 개발 서버(Turbopack)
- `npm run build`: 프로덕션 빌드. 타입 검사도 이걸로 한다.
- `npm run lint`: `next lint`
- `npm test`: 읽기 기록 로직 테스트(`node --test`, Node 22.18 이상)

`package-lock.json`과 `pnpm-lock.yaml`이 둘 다 커밋돼 있다.

`.env.local`에 `MONGODB_URI`가 있어야 한다.
`NEXT_PUBLIC_POSTHOG_KEY`가 있으면 익명 사용 통계를 PostHog(EU)로 보내고, 없으면 보내지 않는다.

MongoDB가 서울에 있어 `vercel.json`에서 함수 리전을 서울(`icn1`)로 맞춘다. 떨어뜨리면 관리자 화면이 시간 초과로 죽는다.

## 구조

데이터는 모두 MongoDB(mongoose)에 있다.

1. **읽기 일정과 관리자 계정**
   - `lib/server/db.ts`가 연결을 `global.mongoose`에 캐시한다. 모든 API 라우트는 먼저 `dbConnect()`를 부른다.
   - 모델은 `models/`(`Schedule`, `Admin`)에 있다. Schedule 필드는 `daycount`, `index`, `year`까지 전부 문자열이다.
   - `date`는 0을 채우지 않은 형식(`2026-1-5`)이다. `lib/date.ts`의 `getKstToday`가 "오늘"을 한국 시간(UTC+9) 기준으로 구한다.
   - 함온성 데이(온라인으로 만나는 날)는 `book`을 `함온성데이`로, `daycount`, `start`, `end`를 빈칸으로 넣는다. 일차와 읽는 날로 세지 않고 달력과 첫 화면에 이름만 보인다.
   - 일정은 관리자 화면(`/admin/schedule`)에서 넣고 고친다.
2. **읽기 기록**(`models/ReadingRecord.ts`): 사람별 읽음, 말씀("내 말씀"), 기도
   - `(name, year, index)`마다 하나다. 다시 기록하면 새 글로 바꾸되, 비워 보낸 칸은 이전 글을 지우지 않는다.
   - 저장과 읽음 목록은 `/api/records`, 모아보기는 `/api/mywords`를 쓴다.
   - 앞사람을 위한 기도에 받는 사람 이름(`prayForName`)을 쓰면, 그 사람 화면의 헤더 이름 옆에 안 본 기도가 있을 때만 '💝 받은 기도 N' 알림이 뜬다. 지난 기도는 기록 폼의 '앞사람을 위한 기도' 줄 옆 '받은 기도'로 다시 본다. 모아보기는 `/api/prayers`를 쓴다. 이름 바꾸기 글씨는 기록 폼에만 둔다. 받은 기도의 마지막으로 본 시각은 그 기기에 둔다(`stores/prayersSeenStore.ts`).
   - 받는 사람 칸은 `/api/names`로 이름을 자동완성한다. 관리자가 `/admin/groups`에 넣은 조 명단(`models/Member.ts`, 해마다 통째로 바꾼다)에서 같은 조 사람을 먼저 보여 준다. 기도 칸을 열면 조원이 버튼으로 뜨고(`components/RecordForm/GroupMateButtons.tsx`), 오늘 가장 최근에 기록한 조원이 맨 앞에 '추천'으로 나온다. 미리 골라 두지는 않는다.
   - 열면 잠깐 뜨는 오늘 인원은 `/api/todayCount`가 `recordedAt`으로 센다. 누구나 볼 수 있는 주소라 이름은 내보내지 않는다.
   - 기록 완료 창의 "오늘 함온성 소식"은 `/api/briefing`이 숫자를 세고(`lib/briefing.ts`) Google Gemini(`GEMINI_MODEL`, 기본 `gemini-3.5-flash-lite`)가 문장만 쓴다. 담은 구절(성경 본문)으로 오늘 해 볼 한마디도 권한다. 이름과 기도 글은 받지도 보내지도 않는다. `GEMINI_API_KEY`가 없거나 5초 안에 못 쓰면 정해진 문장을 쓴다.
   - `daycount`는 한 해 안에서도 1부터 다시 시작하므로 분량은 `year`와 `index`로 구분한다.
   - 사용자 인증은 없다. 멤버는 입력한 이름(앞뒤 공백 제거)으로만 구분하고, 이름은 `stores/userNameStore.ts`에 저장된다.
   - 쓰던 기도는 기록하기 전까지 이 기기에만 날짜별로 둔다(`stores/prayerInputStore.ts`, 30일). 이름을 바꾸면 비운다.
   - 백업은 `scripts/export-records.ts`로 한다.

### 그 밖의 코드

- **컴포넌트 폴더**: `app/page.tsx`에 놓이는 조각은 `components/<이름>/index.tsx`로 둔다. 그 조각에서만 쓰는 컴포넌트는 같은 폴더에, 여럿이 쓰는 것(`LoadError`)은 `components/` 바로 아래에 둔다. 다이얼로그와 그 틀(`Modal`)은 `components/dialogs/`에, 프로바이더는 `components/providers/`에 모은다.
- **`lib/` 폴더**: 어디서 도는 코드인지로 나눈다. DB를 쓰거나 서버에서만 도는 것은 `lib/server/`, 브라우저 기능을 쓰거나 화면에서 API를 부르는 것은 `lib/browser/`, 어디서나 쓰는 계산은 `lib/` 바로 아래에 둔다. 날짜 계산은 `lib/date.ts`, 하루 분량은 `lib/dailyPlan.ts`에 모은다. 컴포넌트 하나만 쓰는 계산은 그 컴포넌트 폴더에 둔다. 화면 코드에서 `lib/server/`는 타입만 import한다.
- **성경 본문**은 `constants/`에 큰 정적 배열로 들어 있다(번역본 3개: 우리말 `woorimalBible.ts`, 개역개정 `revisedBible.ts`, 새한글 `newHangulBible.ts`). 서버 액션 `app/actions/bible.ts`(`getDailyVerse`)가 책 번호와 장 범위로 골라낸다. 이 상수를 클라이언트 컴포넌트에서 import하지 않는다.
- **클라이언트 상태**:
  - 서버 데이터는 TanStack Query(`components/providers/QueryProvider.tsx`, `hooks/useSchedules.ts` → `/api/schedule?year=`)로 가져온다.
  - UI와 사용자 상태는 `stores/`의 Zustand 스토어에 둔다. 파일은 `<이름>Store.ts`, 훅은 `use<이름>Store`로 짓는다(`planStore.ts` → `usePlanStore`).
  - persist 스토어 값을 서버에서도 그려지는 화면에서 읽을 때는 SSR 불일치를 피하려고 `hooks/useStore.ts`를 거친다. 일정을 받은 뒤 브라우저에서만 그려지는 조각은 스토어를 바로 읽어도 된다.
- **홈 화면**(`app/page.tsx`)은 클라이언트 페이지 하나로, 달력·영상·요약 이미지·본문·기록 폼·다이얼로그를 이어 붙인다.
  - 카카오톡 같은 로봇이 `/`를 읽어 가면 `next.config.ts`가 `/share`로 돌려, 공유 카드(OG)에 그날 말씀을 넣는다(`lib/shareCard.ts`). 사람은 미리 만든 홈 화면을 본다.
- **관리자**(`/admin`, 일정 편집):
  - `/api/admin/login`이 `Admin` 컬렉션과 bcrypt로 비교한 뒤 무작위 토큰을 `admin_session` 쿠키에 심고 Admin 문서의 `sessionTokens`에 남긴다(기기별 최근 5개, 하루 뒤 만료).
  - `/api/admin/schedule`은 `lib/server/adminAuth.ts`의 `isAdmin`으로 그 토큰을 DB와 맞춰 본다.
  - `middleware.ts`는 쿠키가 있는지만 본다. 그래서 `/admin` 화면은 저마다 데이터를 읽기 전에 `requireAdmin`을 부른다. 새 화면을 만들 때도 넣는다.

- **사용 통계**: `components/providers/AnalyticsProvider.tsx`가 PostHog를 띄워 클릭과 페이지 이동을 자동으로 모은다. 핵심 순간은 `lib/browser/analytics.ts`의 `track`으로 보낸다(`name_entered`, `record_saved`, `share_clicked`, `catch_up_clicked`). 관리자 화면(`/admin`)에서는 띄우지 않는다. 이름과 기도·말씀 내용은 보내지 않는다. 그 글이 보이는 영역에는 `ph-no-capture`를 붙인다.

UI 문구와 코드 주석은 한국어로 쓴다.
