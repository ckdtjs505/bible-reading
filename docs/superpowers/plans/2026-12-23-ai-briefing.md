# 기록 완료 창 AI 브리핑 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기록하고 복사하기 뒤 완료 창에 "오늘 함께 읽었다, 내일도 함께하자"를 전하는 3~4문장 AI 브리핑을 띄운다.

**Architecture:** 서버 경로 `/api/briefing`이 DB에서 숫자를 직접 계산해(`lib/briefing.ts`의 순수 함수로 사실 묶음을 만든다) Claude Haiku에 문장만 쓰게 한다. 키가 없거나 실패·5초 초과면 같은 사실로 만든 정해진 문장을 돌려준다. 완료 창(`RecordSheet`)은 TanStack Query로 받아 고정 높이 자리에 보인다.

**Tech Stack:** Next.js 15 App Router, `@anthropic-ai/sdk`(새 의존성), mongoose, TanStack Query, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-23-ai-briefing-design.md`

## Global Constraints

- 모델은 `claude-haiku-5-5`, `output_config: { effort: "low" }`, `max_tokens: 1024`, `thinking`은 보내지 않는다(Haiku 5.5는 기본 켜짐). 클라이언트 `timeout: 5000`, `maxRetries: 0`.
- AI에 이름과 기도 글을 보내지 않는다. 요청 본문에도 이름을 받지 않는다(`year`, `index`, `myMessage`만).
- 숫자는 서버가 계산한 값만. 프롬프트에 "받은 숫자 외의 숫자를 쓰지 말 것"을 넣는다.
- 말투: 높임말, 3~4문장, 이모지 많아야 하나, 해설·설교·평가 금지.
- `ANTHROPIC_API_KEY`가 없으면 AI를 부르지 않는다(로컬·프리뷰).
- 브리핑 영역에 `ph-no-capture`. 완료 창 높이가 브리핑 도착으로 출렁이지 않게 자리를 미리 잡는다.
- UI 문구와 주석은 한국어. 의존성 추가 시 `pnpm-workspace.yaml`은 커밋하지 않고, `package-lock.json`과 `pnpm-lock.yaml`을 둘 다 갱신한다.

## Review Focus

- 담은 구절이 공동체 많이 담은 구절(3명 이상)에 하나도 없을 때: 내 말씀 연결 문장 없이 자연스럽게 쓴다 → Task 1 테스트 `mine이 비어도 사실 묶음이 만들어진다`.
- 다음 분량이 없거나(마지막 날) 함온성 데이일 때: 내일 예고를 빼거나 "함온성 데이"로 말한다 → Task 1 테스트 `다음 분량이 함온성 데이면 이름만`, `다음 분량이 없으면 null`.
- 아무나 부를 수 있는 공개 주소라 큰 본문·잘못된 값으로 비용을 쓰게 할 수 있음 → Task 2에서 `year`/`index` 형식과 `myMessage` 2000자 제한, 어기면 400.
- AI가 refusal이나 빈 글을 줄 때: 정해진 문장으로 → Task 2에서 `stop_reason !== "end_turn"`이거나 글이 비면 fallback.
- 같은 날 다시 기록해 완료 창을 또 열 때: 같은 입력이면 다시 부르지 않는다 → Task 3에서 queryKey `["briefing", year, index, myMessage]`, `staleTime: Infinity`.

---

### Task 1: 사실 묶음과 정해진 문장 (`lib/briefing.ts`)

**Files:**
- Create: `lib/briefing.ts`
- Test: `tests/briefing.test.ts`

**Interfaces:**
- Consumes: `SharedVerse`, `parseVerses`(`lib/footprints.ts`), `ScheduleItem` 모양(`{ daycount, book, start, end }`).
- Produces:
  - `type BriefingFacts = { day: number; todayCount: number; reading: string; top: { ref: string; count: number } | null; mine: { ref: string; count: number }[]; tomorrow: string | null }`
  - `buildBriefingFacts(input: { plan: { daycount: string; book: string; start: string; end: string }; next: { book: string; start: string; end: string } | null; todayCount: number; shared: SharedVerse[]; myMessage: string }): BriefingFacts`
  - `briefingPrompt(facts: BriefingFacts): string` (AI에 줄 user 메시지)
  - `fallbackBriefing(facts: BriefingFacts): string`
  - `formatReading({ book, start, end }): string` → `"요한계시록 19-22장"`, start===end면 `"룻기 1장"`, `book === "함온성데이"`면 `"함온성 데이"`.
  - ref 모양: `"요한계시록 19:1"`.

- [ ] **Step 1: 실패하는 테스트 작성** (`tests/briefing.test.ts`)

```ts
test("가장 많이 담은 구절과 내가 담은 구절의 수를 고른다", () => {
  const shared = [
    { book: "요한계시록", chapter: 19, verse: 1, count: 32 },
    { book: "요한계시록", chapter: 21, verse: 4, count: 11 },
  ];
  const f = buildBriefingFacts({
    plan: { daycount: "71", book: "요한계시록", start: "19", end: "22" },
    next: { book: "창세기", start: "1", end: "3" },
    todayCount: 172, shared,
    myMessage: "요한계시록\n21:4 모든 눈물을 그 눈에서 닦아 주시니",
  });
  assert.deepEqual(f, {
    day: 71, todayCount: 172, reading: "요한계시록 19-22장",
    top: { ref: "요한계시록 19:1", count: 32 },
    mine: [{ ref: "요한계시록 21:4", count: 11 }],
    tomorrow: "창세기 1-3장",
  });
});
test("mine이 비어도 사실 묶음이 만들어진다", ...)  // 담은 구절이 shared에 없으면 mine: [], shared 비면 top: null
test("다음 분량이 함온성 데이면 이름만", ...)       // next.book "함온성데이" → tomorrow "함온성 데이"
test("다음 분량이 없으면 null", ...)              // next null → tomorrow null
test("정해진 문장에는 받은 숫자만 들어간다", () => {
  const text = fallbackBriefing(f);
  assert.match(text, /172명/); assert.match(text, /32명/); assert.match(text, /창세기 1-3장/);
});
test("프롬프트에 이름 칸이 없고 숫자가 들어간다", () => {
  const p = briefingPrompt(f);
  assert.match(p, /172/); assert.doesNotMatch(p, /이름/);
});
```

- [ ] **Step 2: 실패 확인** — Run: `node --test tests/briefing.test.ts` → FAIL(모듈 없음)
- [ ] **Step 3: `lib/briefing.ts` 구현.** `mine`은 `parseVerses(myMessage)`의 각 구절을 `shared`에서 찾아 있는 것만, `top`은 `shared` 중 count 최댓값. `briefingPrompt`는 사실을 한 줄씩 나열하고 Global Constraints의 말투·숫자 규칙을 담는다. `fallbackBriefing`은 2~3문장, 예: `"오늘 172명이 요한계시록 19-22장을 함께 읽었어요. 가장 많은 마음에 닿은 말씀은 요한계시록 19:1(32명)이에요. 내일은 창세기 1-3장을 읽어요. 내일도 함께해요."` (top·tomorrow가 null이면 그 문장을 뺀다)
- [ ] **Step 4: 통과 확인** — Run: `npm test` → 기존 53개 + 새 테스트 모두 PASS
- [ ] **Step 5: 커밋** — `git add lib/briefing.ts tests/briefing.test.ts && git commit -m "feat: AI 브리핑 사실 묶음과 정해진 문장"`

### Task 2: 브리핑 서버 경로 (`/api/briefing`)

**Files:**
- Create: `app/api/briefing/route.ts`
- Modify: `package.json`, `package-lock.json`, `pnpm-lock.yaml`(의존성 `@anthropic-ai/sdk`)

**Interfaces:**
- Consumes: Task 1의 `buildBriefingFacts`, `briefingPrompt`, `fallbackBriefing`; `dbConnect`, `ReadingRecord`, `Schedule`, `countSharedVerses`, `getKstMidnight`, `getKstToday`.
- Produces: `POST /api/briefing` 본문 `{ year: string; index: string; myMessage: string }` → `200 { text: string; ai: boolean }`, 잘못된 입력 `400`.

- [ ] **Step 1: 의존성 추가** — `npm install @anthropic-ai/sdk` 뒤 `npx pnpm@9 install --lockfile-only`. `git status`에 `pnpm-workspace.yaml`이 생기면 지운다.
- [ ] **Step 2: 경로 구현.**
  - 검증: `year` `/^\d{4}$/`, `index` `/^\d{1,4}$/`, `myMessage`는 문자열 2000자 이하. 아니면 400.
  - 숫자: 오늘 인원은 `/api/todayCount`와 같은 쿼리(distinct name, recordedAt ≥ KST 0시, year±1), `shared`는 `/api/sharedVerse`와 같은 쿼리로 `countSharedVerses`. `plan`은 `Schedule.findOne({ year, index })`, `next`는 같은 해 `index+1`(없으면 null). 셋을 `Promise.all`.
  - AI: `process.env.ANTHROPIC_API_KEY`가 있으면 `new Anthropic({ timeout: 5000, maxRetries: 0 })`로 `messages.create({ model: "claude-haiku-5-5", max_tokens: 1024, output_config: { effort: "low" }, system: <말투 규칙>, messages: [{ role: "user", content: briefingPrompt(facts) }] })`. `stop_reason === "end_turn"`이고 text 블록 글이 있으면 `{ text, ai: true }`.
  - 그 밖(키 없음, 예외, refusal, 빈 글)은 `{ text: fallbackBriefing(facts), ai: false }`. 예외는 `console.error`만.
  - 응답 캐시 없음(`dynamic = "force-dynamic"`).
- [ ] **Step 3: 확인** — 개발 서버에서 `curl -s -X POST localhost:3000/api/briefing -H 'content-type: application/json' -d '{"year":"2026","index":"71","myMessage":""}'` → `ai:false`(키 없을 때)와 정해진 문장. `-d '{"year":"x"}'` → 400. `npx tsc --noEmit -p .` 통과.
- [ ] **Step 4: 커밋** — `git add app/api/briefing package.json package-lock.json pnpm-lock.yaml && git commit -m "feat: AI 브리핑 서버 경로"`

### Task 3: 완료 창에 브리핑 보이기

**Files:**
- Modify: `lib/records-api.ts`(함수 추가), `components/RecordForm/RecordSheet.tsx`, `components/RecordForm/index.tsx`(props 전달), `CLAUDE.md`(한 줄), `DESIGN.md`(기록 상자 절에 한 줄)

**Interfaces:**
- Consumes: Task 2의 `POST /api/briefing`.
- Produces: `fetchBriefing(input: { year: string; index: string; myMessage: string }): Promise<string>`(`lib/records-api.ts`); `RecordSheet`에 새 prop `briefing: { year: string; index: string; myMessage: string }`.

- [ ] **Step 1: `fetchBriefing` 추가.** 실패하면 throw.
- [ ] **Step 2: `RecordSheet`에 브리핑 칸.** 위치: 상태 안내 문단 아래, "이렇게 복사됐어요" 위. `useQuery({ queryKey: ["briefing", year, index, myMessage], queryFn, enabled: copyResult !== null, staleTime: Infinity, retry: false })`. 쓰는 중: "오늘 함온성 소식을 모으는 중…"(text-muted), 실패: 칸을 숨기지 말고 "오늘도 함께해 주셔서 고맙습니다."를 보인다. 칸은 `min-h-[6.5rem]`, 왼쪽 정렬, `ph-no-capture`, `aria-live="polite"`. 제목 "오늘 함온성 소식".
- [ ] **Step 3: `RecordForm`이 `briefing={{ year: currentPlan.date.split("-")[0], index: currentPlan.index, myMessage }}`를 넘긴다**(이미 렌더에서 만든 `myMessage` 재사용).
- [ ] **Step 4: 문서** — CLAUDE.md "읽기 기록" 절에 브리핑 한 줄(경로, 이름·기도 안 보냄, `ANTHROPIC_API_KEY` 없으면 정해진 문장), DESIGN.md 기록 상자 절에 완료 창 순서 한 줄.
- [ ] **Step 5: 확인** — `npx tsc --noEmit -p .`, `npm run lint`, `npm test` 통과. 깨끗한 clone에서 `npx pnpm@9 install --frozen-lockfile && npx pnpm@9 run build` 통과.
- [ ] **Step 6: 커밋** — `git add lib/records-api.ts components/RecordForm CLAUDE.md DESIGN.md && git commit -m "feat: 기록 완료 창에 오늘 함온성 소식 보이기"`
