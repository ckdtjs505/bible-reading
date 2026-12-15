# 사용 통계(PostHog) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 유입·재방문·동선을 PostHog에서 볼 수 있게 익명 사용 통계를 모은다.

**Architecture:**
- 클라이언트 Provider 하나가 `posthog-js`를 초기화한다. 키가 없으면 아무것도 하지 않는다.
- 클릭과 페이지 이동은 자동으로 수집한다.
- 핵심 순간 3개는 `track()`으로 직접 보낸다.
- 기도·말씀·이름이 보이는 영역은 `ph-no-capture`로 수집에서 뺀다.

**Tech Stack:** Next.js 15 App Router, React 19, posthog-js

**Spec:** `docs/superpowers/specs/2026-12-15-usage-analytics-design.md`

## Global Constraints

- 이름은 PostHog로 보내지 않는다. `identify`를 쓰지 않고, 이벤트 속성에도 이름을 넣지 않는다.
- 기도·말씀 내용은 PostHog로 보내지 않는다.
  - 입력칸은 `maskAllInputs`로 가린다.
  - 그 글과 이름이 보이는 영역에는 `ph-no-capture` 클래스를 붙인다.
- 호스트는 EU(`https://eu.i.posthog.com`)다. 키는 `NEXT_PUBLIC_POSTHOG_KEY`이고, 없으면 초기화하지 않는다.
- 세션 녹화는 끈다(`disable_session_recording: true`). 켜는 건 마스킹을 확인한 뒤 따로 결정한다.
- 이벤트 이름은 정확히 `name_entered`, `record_saved`, `share_clicked` 세 개다.
- UI 문구와 주석은 한국어로 쓴다.
- 안내 문구는 정확히 "서비스 개선을 위해 익명 사용 통계를 모읍니다"이고, 이름 입력 다이얼로그에 넣는다.

## Review Focus

1. **자동 수집되는 클릭 텍스트에 이름이나 기도가 섞이는 경우**
   - autocapture는 누른 요소의 글자를 보낸다.
   - 기록 영역(`#userContent`), `MyWordsDialog`, `TodayReading`과 `Verses`에서 이름이 보이는 곳은 전부 `ph-no-capture` 안에 있어야 한다.
   - Task 2에서 Network 탭으로 확인한다.
2. **키가 없는 로컬이나 프리뷰**: 에러 없이 요청이 0건이어야 한다. Task 1에서 확인한다.
3. **카톡 인앱 브라우저**: `navigator.share`가 없는 환경이다. 복사로 공유하는 경로에서도 `share_clicked`가 한 번 나가야 한다.
4. **기록 저장 실패**: `record_saved`는 저장에 성공했을 때만 나간다.
5. **광고 차단기가 PostHog를 막는 경우**: 앱 동작(기록, 복사)에 영향이 없어야 한다. `track`은 예외를 던지지 않는다.

---

### Task 1: PostHog 초기화 Provider

**Files:**
- Create: `components/AnalyticsProvider.tsx`
- Create: `lib/analytics.ts`
- Modify: `app/layout.tsx` (`QueryProvider` 안쪽을 `AnalyticsProvider`로 감싼다)
- Modify: `package.json` (`npm install posthog-js`. 이 명령이 `package-lock.json`을 갱신한다. `pnpm-lock.yaml`도 `pnpm install --lockfile-only`로 맞춘다)

**Interfaces:**
- Produces:
  - `track(event: "name_entered" | "record_saved" | "share_clicked"): void`, `lib/analytics.ts`에 둔다. 속성 인자는 없다. 초기화 전이거나 키가 없으면 아무것도 하지 않는다. 예외를 던지지 않는다.
  - `AnalyticsProvider({ children })`: `"use client"` 컴포넌트.

- [ ] **Step 1: `posthog-js`를 설치하고 두 lock 파일을 갱신한다**

- [ ] **Step 2: `components/AnalyticsProvider.tsx`를 만든다**
  - `useEffect`에서 키가 있을 때만 `posthog.init(key, {...})`를 부른다.
  - 설정값:
    - `api_host: "https://eu.i.posthog.com"`
    - `person_profiles: "identified_only"`
    - `autocapture: true`
    - `capture_pageview: true`
    - `disable_session_recording: true`
    - `mask_all_text: false`
    - `session_recording: { maskAllInputs: true }`

- [ ] **Step 3: `lib/analytics.ts`의 `track`을 만들고 `app/layout.tsx`에 Provider를 붙인다**
  - `track`은 `posthog.__loaded`일 때만 `posthog.capture(event)`를 부르고, try/catch로 감싼다.

- [ ] **Step 4: 빌드와 키 없는 상태를 확인한다**
  - Run: `npm run build`
  - Expected: 성공
  - `.env.local`에 키가 없는 상태로 `npm run dev`를 띄우고 홈을 연다.
  - Expected: 콘솔 에러가 없고, Network에 `posthog` 요청이 0건이다.

- [ ] **Step 5: Commit**
  - `feat: PostHog 익명 사용 통계 초기화`

### Task 2: 핵심 이벤트 3개, 수집 제외 영역, 안내 문구

**Files:**
- Modify: `components/LoginDialog.tsx`
  - `enter()`에서 `setUserName(name)` 다음에 `track("name_entered")`를 부른다.
  - form 아래에 안내 문구를 `text-sm text-gray-500`로 넣는다.
- Modify: `components/PrayerJournal.tsx`
  - `handleSaveButton`: `saved`가 fulfilled인 분기(`addCompletedIndexList` 옆)에서 `track("record_saved")`를 부른다.
  - `handleShare`와 `handleRetryCopy`: 각각 시작할 때 `track("share_clicked")`를 부른다.
  - `#userContent` div에 `ph-no-capture`를 붙인다.
- Modify: `components/MyWordsDialog.tsx`: 말씀 목록 컨테이너에 `ph-no-capture`를 붙인다.
- Modify: `components/TodayReading.tsx`, `components/Verses.tsx`: `userName`을 렌더하는 요소에만 `ph-no-capture`를 붙인다.

**Interfaces:**
- Consumes: `track` (Task 1)

- [ ] **Step 1: 위 수정을 적용한다**

- [ ] **Step 2: 테스트 키로 실제 전송을 확인한다**
  - PostHog 테스트 프로젝트 키를 `.env.local`에 넣고 `npm run dev`를 띄운다.
  - 아래 동작을 차례로 하면서 Network 탭에서 `eu.i.posthog.com` 요청을 본다.
    - 이름 입력
    - 구절 선택
    - 기도 입력
    - 기록하고 복사하기
    - 카톡으로 보내기
    - 다시 복사하기
    - 말씀 모아보기 열기
  - Expected:
    - `name_entered`, `record_saved`, `share_clicked`가 각각 나간다.
    - 어떤 요청 본문(`$elements`의 텍스트 포함)에도 입력한 이름과 기도 문장이 없다.
  - 인터넷을 끊고 기록하면 `record_saved`가 나가지 않는다.

- [ ] **Step 3: 기존 테스트와 빌드를 확인한다**
  - Run: `npm test && npm run lint && npm run build`
  - Expected: 모두 통과

- [ ] **Step 4: Commit**
  - `feat: 이름 입력·기록·공유 이벤트와 기도/이름 수집 제외`

### Task 3: 배포 준비

- [ ] **Step 1: 사용자에게 요청한다**
  - PostHog EU 프로젝트를 만든다.
  - 키를 Vercel 환경변수 `NEXT_PUBLIC_POSTHOG_KEY`(Production·Preview)에 넣는다.
- [ ] **Step 2: `CLAUDE.md`를 갱신한다**
  - 환경변수 줄에 `NEXT_PUBLIC_POSTHOG_KEY`를 추가한다(없으면 수집하지 않음).
  - "그 밖의 코드"에 사용 통계 한 줄을 넣는다(`lib/analytics.ts`의 `track`, 이름과 기도는 `ph-no-capture`).
- [ ] **Step 3: Commit 후 push**
  - 메모리 규칙에 따라 push 전에 승인을 받는다.
