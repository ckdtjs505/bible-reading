---
name: 함온성
description: 함께하는 온라인 성경일독. 공동체가 같은 날 같은 분량을 함께 읽는 달력.
colors:
  ink: "#171717"
  paper: "#ffffff"
  action-blue: "#2563eb"
  action-blue-hover: "#1d4ed8"
  action-blue-tint: "#eff6ff"
  action-blue-ink: "#2563eb"
  selected-day: "#006edc"
  today-yellow: "#ffff76"
  today-yellow-hover: "#ffffa9"
  read-mint: "#cbf1f5"
  verse-mark: "#ffff00"
  sunday-red: "#d10000"
  muted-text: "#6b7280"
  quiet-surface: "#f3f4f6"
  hairline: "#d1d5db"
typography:
  display:
    fontFamily: "Hahmlet, serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Hahmlet, serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Hahmlet, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Hahmlet, serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  calendar-row:
    fontFamily: "Hahmlet, serif"
    fontSize: "1.1875rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  md: "6px"
  tile: "12.8px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.action-blue-hover}"
  button-icon:
    backgroundColor: "{colors.action-blue-tint}"
    textColor: "{colors.action-blue-ink}"
    rounded: "{rounded.full}"
    padding: "12px"
  button-scroll-top:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    size: "48px"
  calendar-tile:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "4px 0"
  calendar-tile-today:
    backgroundColor: "{colors.today-yellow}"
  calendar-tile-read:
    backgroundColor: "{colors.read-mint}"
  calendar-tile-selected:
    backgroundColor: "{colors.selected-day}"
    textColor: "{colors.paper}"
---

# Design System: 함온성

이 문서는 멤버 화면(홈, 읽기 현황) 기준이다. 관리자 화면(`/admin`)은 Tailwind 회색 계열로 만든 별도 업무 화면이고, 이 시스템을 따르지 않아도 된다.

## Overview

**Creative North Star: "함께 펴는 성경 달력"**

화면의 중심은 달력이다. 멤버는 매일 같은 달력을 펴고, 오늘 칸(노랑)과 내가 읽은 칸(민트)을 확인한 뒤, 바로 아래에서 그날 본문을 읽거나 듣는다. 모든 요소는 "오늘 분량을 읽고 기록한다"는 하루의 흐름을 위에서 아래로 한 줄로 따라간다.

흰 바탕에 Hahmlet 세리프 한 가지로 쓰고, 색은 달력의 상태를 알리는 데 주로 쓴다. 장식은 거의 없고, 크고 단순한 조작을 우선한다. 어르신도 설명 없이 쓸 수 있어야 하므로 화려함보다 알아보기 쉬움을 고른다.

**Key Characteristics:**
- 한 열로 쌓이는 모바일 화면. 오늘 말씀 → 달력 → 영상 → 요약 이미지 → 본문 → 기도일기 순서. 영상과 요약 이미지는 오늘 본문에 대한 설명이라 본문보다 먼저 온다. 본문까지 멀지 않게 위 구역은 낮게 둔다.
- 색은 상태 신호(오늘, 읽음, 선택, 주일)다.
- 본문 글자 크기는 사용자가 9단계로 바꾼다.
- 그림자와 층은 거의 없는 평평한 화면.

## Colors

흰 바탕과 거의 검은 글자 위에, 달력 상태를 알리는 밝은 신호색 몇 가지가 얹힌 팔레트다.

### Primary
- **함온성 파랑**: 주요 버튼(로그인, 저장, 맨 위로)의 바탕. 한 화면에서 "지금 누를 것"을 가리킨다.
- **연파랑 바탕 / 진파랑 글자**: 둥근 아이콘 버튼과 듣기(TTS) 버튼. 파랑을 약하게 쓴 보조 행동.

### Secondary
- **선택한 날 파랑**: 달력에서 지금 보고 있는 날. 흰 글자와 함께 쓴다.

### Tertiary
- **오늘 노랑**: 달력의 오늘 칸.
- **읽음 민트**: 내가 읽기를 마친 날. 오늘을 읽었으면 노랑보다 민트가 먼저 보인다.
- **말씀 표시 노랑**: 눌러서 담아 둔 구절의 형광펜 바탕.
- **주일 빨강**: 달력의 일요일 날짜. 토요일은 파랑 글자.

### Neutral
- **먹색**: 본문과 제목 글자.
- **종이 흰색**: 페이지 바탕.
- **흐린 회색 글자**: 보조 설명, 비활성 안내.
- **조용한 회색 바탕**: 비활성 칸, hover 바탕.
- **가는 선 회색**: 글자 크기 버튼 테두리, 입력칸 테두리.

### 테마 (sonia-ui)
바탕·글자·강조 같은 일반 색은 [sonia-ui](https://github.com/ckdtjs505/sonia-ui) 테마가 정한다. `<html data-theme>` 하나로 화면 전체가 바뀌고, 성경 설정에서 고른다.
- 말씀 읽기에 맞는 셋만 쓴다(`app/themes.ts`): 함온성(기본, 흰 바탕과 파랑), 세피아, 다크. 함온성 테마는 sonia-ui에 있다. 값을 바꾸려면 이 앱에서 덮지 말고 sonia-ui를 고친다.
- 코드에서는 역할 이름으로만 쓴다: `bg-background` `bg-surface` `bg-surface-muted` `text-foreground` `text-muted` `border-border` `bg-primary` `text-on-primary` `bg-primary-soft`.
- 위의 오늘 노랑, 읽음 민트, 주일 빨강, 토요일 파랑, 말씀 표시 노랑, 오류 빨강만 이 앱이 따로 정한다(`app/globals.css`의 `--app-*`). 어두운 테마(`data-scheme="dark"`)에서는 값만 바뀐다.
- `dark:` 변형을 쓰지 않는다. 테마가 해결한다.

### Named Rules
**The Calendar Speaks Rule.** 노랑·민트·선택 파랑은 달력 상태 전용이다. 다른 요소의 장식이나 강조에 빌려 쓰지 않는다.

**The Read Wins Rule.** 한 칸에 오늘과 읽음이 겹치면 읽음(민트)이 보인다. 기록을 마쳤다는 신호가 "오늘"이라는 사실보다 중요하다.

## Typography

**Display Font:** Hahmlet (with serif)
**Body Font:** Hahmlet (with serif)
**성경 본문 글꼴:** 성경 설정에서 고른다(`app/fonts.ts`): 함렛(기본), 고운바탕, 나눔명조, 본명조, 본고딕. `.bible-text`에만 들어가고 나머지 화면은 늘 함렛이다. 기본 글꼴만 미리 받는다.

**Character:** 한 가족의 가변 세리프 하나로 제목부터 본문까지 쓴다. 성경 본문다운 차분함이 있고, 굵기만으로 위계를 나눈다.

### Hierarchy
- **Display**: 맨 위 오늘 말씀("요한계시록 5-9장", 28px). 화면에서 가장 큰 글씨다. 여러 권을 읽는 날은 한 문단으로 이어 18px로 줄여 같은 높이에 담는다. 서비스 이름 "함온성"은 그 위에 16px로 작게 둔다.
- **Title**: 본문의 책 이름, 빈 날 안내 같은 구역 머리.
- **Body**: 성경 본문과 기도일기. 기본값은 글자 크기 4단계(text-lg)이고, 사용자가 text-xs부터 text-5xl까지 9단계로 바꾼다.
- **Label**: 버튼과 작은 안내.
- **Calendar Row**: 한 주 일정의 분량 표기. 책 이름과 장은 줄이 바뀌어도 떨어지지 않게 한다.

### Named Rules
**The Reader Sets The Size Rule.** 본문 크기는 `stores/bibleSettingsStore.ts`의 단계로만 바꾼다. 본문에 고정 글자 크기를 박지 않는다. 쓰는 단계들은 Tailwind `safelist`에 들어 있어야 한다.

## Layout

휴대폰 폭 한 열이 기본이다. 구역은 위에서 아래로 쌓이고, 구역 안쪽 여백은 16px(p-4)이다. 요소 사이 간격은 8px(gap-2), 다이얼로그 같은 상자 안쪽은 24px(p-6)이다. 달력은 열 폭을 꽉 채우고, 다이얼로그는 가운데 정렬로 최대 28rem(max-w-md)이다. 반응형 분기는 거의 없다. 넓은 화면에서는 홈 전체를 같은 한 열(최대 42rem, max-w-2xl)로 가운데 둔다. 구역마다 폭을 다르게 하지 않는다.

## Elevation & Depth

평평한 화면이다. 깊이는 색 면과 가는 선으로 나눈다. 그림자는 화면 위에 떠 있는 것에만 쓴다. 맨 위로 버튼과 다이얼로그가 그렇다.

### Shadow Vocabulary
- **떠 있는 버튼** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): 맨 위로 버튼 같은 고정 버튼.
- **버튼 안쪽 빛** (`box-shadow: inset 0 2px 4px 0 rgb(255 255 255 / 0.1)`): Headless UI 기본 버튼의 아주 약한 안쪽 하이라이트.

### Named Rules
**The Flat Page Rule.** 페이지에 붙어 있는 요소에는 그림자를 주지 않는다. 그림자는 위에 떠 있다는 뜻으로만 쓴다.

## Shapes

부드럽게 둥근 모서리가 기본이다. 일반 버튼은 살짝 둥글게, 달력 칸은 그보다 둥글게 둔다. 아이콘 버튼, 맨 위로 버튼은 완전한 원이나 알약 모양이다. 날카로운 직각 모서리는 쓰지 않는다.

## Components

### Buttons
크고 단순하게 누르는 버튼을 목표로 한다.
- **Shape:** 살짝 둥근 모서리.
- **Primary:** 함온성 파랑 바탕, 흰 글자, 굵은 label.
- **Hover / Focus:** hover 시 한 단계 진한 파랑(action-blue-hover)으로 바뀐다. 흰 글자 대비 4.5:1 이상을 지키려고 Tailwind blue-500이 아닌 blue-600을 쓴다.
- **Size:** 높이 44px 이상(min-h-11), 글자 16px.
- **Icon:** 연파랑 원형 버튼. 보조 동작(말씀 모아보기 등)에 쓴다.
- **Outline:** 회색 가는 선 사각 버튼. 글자 크기 가−/가+에 쓴다.

### 본문 도구 줄
본문 바로 위 한 줄(44px). 왼쪽에 번역본 목록, 오른쪽에 글자 크기(가−/가+)와 듣기 버튼을 둔다. 말씀이 빨리 보이게 휴대폰에서도 두 줄로 늘리지 않는다.
- **번역본:** 기본 선택 목록(select). 회색 가는 선, 글자 16px. TTS 재생 중에는 반투명(opacity 50%)으로 막는다.
- **글자 크기:** 가장 작거나 클 때 해당 버튼을 흐리게 막는다.

### Inputs / Fields
- **Style:** 회색 가는 선, 살짝 둥근 모서리, 높이 40px(h-10).
- **Focus:** 따로 정한 스타일 없이 브라우저 기본값.

### Calendar (Signature Component)
함온성의 얼굴이다. `components/Calendar/index.tsx`가 두 화면을 오간다.
- **아래 줄**: 달력 맨 아래에 두 보기가 함께 쓰는 한 줄. 왼쪽에 그 달의 읽은 날 수(민트 동그라미가 색 설명을 겸한다), 오른쪽에 "오늘"과 작은 `[한 주 | 한 달]` 버튼을 둔다. 처음에는 한 달이고, 그다음부터는 마지막에 고른 보기로 연다. 이동 줄에는 넘기기 버튼과 잘못 누르지 않게 다른 버튼을 두지 않는다.
- **오늘**: 아래 줄의 밑줄 친 "오늘"은 색 설명이자 버튼이다. 누르면 오늘로 돌아가 오늘 분량을 고른다.
- **자리 고정**: 날짜를 고르거나 보기·달을 바꿔도 위아래 내용이 움직이지 않게 한다. 달력은 한 주 화면 높이(22rem)를 차지하고, 오늘 말씀 영역은 말씀이 있는 날과 없는 날의 높이가 같다. 이 영역에 있다 없다 하는 버튼을 넣지 않는다. 고른 줄은 굵기를 바꾸지 않고 바탕색으로만 알린다.
- **한 주**: 하루에 한 줄. 날짜 동그라미, 요일, 분량("데살로니가후서 1-3장", 19px), 읽음 표시를 둔다. 줄 전체(44px)가 버튼이다. 본문까지 스크롤이 길어지지 않게 이보다 키우지 않는다.
- **한 달(기본)**: react-calendar. 칸에는 날짜 숫자만 둔다. 칸 안에 책 이름을 넣지 않는다(글씨가 작아지고 빽빽해진다). 4~6줄이 한 주 화면과 같은 높이를 나눠 채운다.
- 상태는 날짜 숫자 뒤의 동그라미(한 주 36px, 한 달 40px)로만 알린다: 오늘 노랑, 읽음 민트, 선택 파랑(흰 숫자). 겹치면 선택, 읽음, 오늘 순서로 이긴다.
- 날짜 동그라미의 바탕으로 일정 유무를 알린다: 읽을 말씀이 있는 날은 아주 옅은 회색(#f1f5f9), 없는 날은 바탕 없이 숫자만 두고 누를 수 없다. 테두리는 두르지 않는다.
- 한 달 화면에서 읽은 날은 민트 바탕색으로만 알린다. 체크 같은 표시를 덧붙이지 않고 날짜 숫자를 그대로 둔다.
- 일요일은 주일 빨강, 토요일은 파랑 글자. 칸 사이에 선이나 색 블록을 두지 않고 여백으로 나눈다.
- 고른 날의 분량은 달력 위 오늘 말씀 영역(`components/Header/DayMessage.tsx`)에 가장 크게 나온다.

### 오늘 인원
열면 화면 아래에서 올라와 7초 뒤 내려가는 하늘색(`primary-soft`) 띠(`components/TodayCount/index.tsx`). 제목은 18px이고 인원만 파랗다. 말을 거는 글이라 화면에 자리를 두지 않는다. 7초가 길면 띠 어디든 눌러 바로 닫는다(오른쪽 위 ✕ 표시). "오늘 170명이 함온성을 진행했어요"와 나에게 하는 한마디를 보인다(`components/TodayCount/todayMessage.ts`). 어르신이 많이 쓰시므로 높임말로 쉽게 쓰고 재촉하지 않는다. 아직 안 읽었으면 "천천히 읽고 171번째로 함께해 주세요", 읽었으면 고마움을 전한다. 이름은 보이지 않는다. 본문 없는 날에 기록한 사람은 "본문 없는 날에도 N명이 읽었어요"로 따로 말한다. 설정의 '함께 보기'에서 끌 수 있다.

### 기록 상자
- 기록 상자는 쓰는 곳이다. 복사된 글자 그대로(`formatRecordText`)는 "기록하고 복사하기" 뒤 완료 창의 "이렇게 복사됐어요"에 보인다(길면 창 안에서 스크롤).
- 완료 창 순서: 제목과 복사 안내 → 오늘 함온성 소식(제목 없이 AI 몇 문장, 자리를 미리 잡아 높이가 출렁이지 않음) → "이렇게 복사됐어요" → 큰 버튼.
- 쓰는 곳은 카톡 글과 같은 순서로 칸을 둔다. 골라 쓰는 기도는 제목 바로 옆 넣기 스위치로 고르고, 끄면 칸이 접히고 미리보기에서도 빠진다.
- 창을 여는 버튼은 자기 줄 오른쪽 끝에 "○○ ›"로 둔다: 받은 기도(앞사람 기도 줄), 이름 바꾸기(이름 줄), 모아보기(말씀 줄).

### Verse Line
- 장이 바뀔 때마다 "5장"(시편은 "5편")을 굵게 쓰고, 그 아래 구절은 작고 흐린 절 번호와 본문으로 쓴다. 구절 사이는 1.3em 띄운다.
- 줄 간격은 기본 글자 크기까지 1.7이고, 글자가 커질수록 1.5까지 좁아진다. 더 좁히면 형광펜이 윗줄 글자를 가린다.
- 줄은 낱말 사이에서만 바꾼다(`word-break: keep-all`).
- 구절을 누르면 노랑 형광펜으로 담기고, 한 번 더 누르면 빠진다. 첫 책 제목 아래에 이 안내를 늘 한 줄로 보인다. 키보드(Enter, Space)로도 담는다.
- TTS로 읽는 중인 구절은 파란 밑줄과 연파랑 바탕으로 따라간다.

## Do's and Don'ts

### Do:
- **Do** 새 화면도 흰 바탕, Hahmlet 한 가지, 한 열 구성으로 만든다.
- **Do** 달력 상태는 노랑(오늘), 민트(읽음), 선택 파랑으로만 표시한다.
- **Do** 본문 크기는 글자 크기 단계를 따르게 만든다.
- **Do** 누르는 영역은 높이 44px 이상(min-h-11)으로 잡는다. 체크박스처럼 표시가 작은 요소는 줄 전체를 44px로 잡는다.
- **Do** 주요 행동 하나에만 함온성 파랑 바탕을 쓴다.

### Don't:
- **Don't** 노랑·민트·선택 파랑을 달력과 말씀 표시 밖의 장식에 쓰지 않는다.
- **Don't** 두 번째 글꼴을 들이지 않는다.
- **Don't** 페이지에 붙은 카드나 구역에 그림자를 주지 않는다.
- **Don't** 본문에 고정 글자 크기를 주지 않는다.
