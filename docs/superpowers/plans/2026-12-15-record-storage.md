# 읽기 기록 저장소 전환 구현 계획

**Goal:** 읽기 기록의 저장과 조회를 구글 시트에서 MongoDB로 한 번에 옮긴다.

**Architecture:** 입력 검증과 시트 행 합치기는 순수 함수(`lib/readingRecord.ts`)로 두고 테스트한다. API 라우트와 관리자 화면은 `models/ReadingRecord.ts`를 읽고 쓴다. 이관과 백업은 `scripts/`에서 Node로 바로 돌린다.

**Tech Stack:** Next.js 15, mongoose 9, `node --test`(Node 22.18 이상). 새 의존성 없음.

**Spec:** `docs/superpowers/specs/2026-12-14-record-storage-design.md`

## Global Constraints
- 카톡 복사 글과 점검표 글의 형식은 바꾸지 않는다.
- 저장이 확인된 뒤에만 "기록 완료"를 보여준다.
- 시트는 읽기만 한다. 운영 DB 이관과 배포는 따로 승인받는다.
- UI 문구와 주석은 한국어. 시험은 시험용 DB로만 한다.

## 설계에서 달라진 점
- 일차(daycount)는 2026년에 두 번 1부터 시작한다(1/5, 9/7). 점검표 API는 오늘 앞뒤 30일 일정의 번호로 찾는다.
- `/admin` 대시보드도 시트를 읽고 있어 함께 바꾼다. 관리자 화면의 일차별 집계 방식은 그대로 둔다.

## Review Focus
- 이름 앞뒤 공백: 같은 사람으로 저장·조회된다 (Task 1, 2)
- 다시 기록할 때 빈 칸: 이전 글이 지워지지 않는다 (Task 2)
- 같은 기록을 동시에 두 번 전송: 한 건만 남는다 (Task 2)
- 문자열이 아닌 값(객체 등): 400으로 거절한다 (Task 1, 2)
- 상반기의 같은 일차 기록: 하반기 점검표에 O로 나오지 않는다 (Task 2)

### Task 1: 모델과 순수 함수
**Files:** `models/ReadingRecord.ts`, `lib/readingRecord.ts`, `tests/readingRecord.test.ts`, `package.json`(`test`), `tsconfig.json`, `lib/db.ts`(`maxPoolSize: 5`)
**Produces:**
- `parseRecordInput(body: unknown): RecordInput | null`
- `mergeSheetRows(rows: SheetRow[], daycounts: Map<string, string>): MergedRecord[]` (키는 `연도-번호`, 일정에 없으면 오류)
- `formatKstDate(date: Date): string` → `2026. 1. 5`
- [ ] 테스트 작성, 실패 확인, 구현, 통과, 커밋

### Task 2: API
**Files:** `app/api/records/route.ts`, `app/api/readingStatus/route.ts`, `app/api/mywords/route.ts`, `lib/server-utils.ts`
**Produces:**
- `POST /api/records` → `{ success: true }`, 잘못된 입력 400, 저장 실패 500
- `GET /api/records?userName&year` → `{ indexes: string[] }`
- `POST /api/readingStatus` `{ names, daycounts }` → `{ [name]: number[] }`
- `getReadingLogs(year: string): Promise<ReadingStatus>` (예전 시트 행 모양)
- [ ] 구현, 시험 DB로 Review Focus 항목 확인, 커밋

### Task 3: 화면
**Files:** `components/PrayerJournal.tsx`, `lib/records-api.ts`, `app/readingStatus/page.tsx`, `app/admin/page.tsx`, `app/admin/status/page.tsx`. `lib/google-api.ts` 삭제
- [ ] 전환, 시트 참조가 이관 스크립트에만 남았는지 확인, 브라우저로 확인, 커밋

### Task 4: 이관·백업 스크립트와 문서
**Files:** `scripts/migrate-records.ts`, `scripts/export-records.ts`, `.gitignore`(`/backup`), `CLAUDE.md`, `PRODUCT.md`
- [ ] 기본은 미리보기, `--write`일 때만 저장, 이미 있는 기록은 그대로 둔다
- [ ] 시험 DB로 두 번 돌려 두 번째에 새로 들어간 기록이 0건인지 확인, 커밋
