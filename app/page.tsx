"use client";

import Calendar from "@/components/Calendar";
import Header from "@/components/Header";
import HelpDialog from "@/components/dialogs/HelpDialog";
import LoadError from "@/components/LoadError";
import LoginDialog from "@/components/dialogs/LoginDialog";
import MyWordsDialog from "@/components/dialogs/MyWordsDialog";
import PrayersForMeDialog from "@/components/dialogs/PrayersForMeDialog";
import RecordForm from "@/components/RecordForm";
import ScrollUpButton from "@/components/ScrollUpButton";
import { CalendarSkeleton, VersesSkeleton } from "@/components/Skeletons";
import SummaryImg from "@/components/SummaryImg";
import TodayCount from "@/components/TodayCount";
import Verses from "@/components/Verses";
import VerseMarks from "@/components/VerseMarks";
import YoutubeVideo from "@/components/YoutubeVideo";
import { useSchedules } from "@/hooks/useSchedules";

// 첫 화면: 헤더, 달력, 영상, 요약 그림, 본문, 기록 폼, 창들을 위에서 아래로 잇는다
export default function Home() {
  const currentYear = new Date().getFullYear().toString();
  const { data: schedules, isError, refetch } = useSchedules(currentYear); // 올해 일정

  // 일정을 한 번도 못 받았으면 다시 시도 화면
  if (!schedules && isError) {
    return <LoadError message="읽기 일정을 불러오지 못했어요" onRetry={refetch} />;
  }

  return (
    // 넓은 화면에서는 달력부터 기도까지 같은 폭의 한 열로 가운데 둔다. 본문 한 줄이 너무 길지 않은 폭이다
    <div className="mx-auto max-w-2xl">
      <Header />

      {/* 일정을 받으면 내용, 받는 중이면 자리표시 */}
      {schedules ? (
        <>
          <Calendar></Calendar>

          {/* 영상과 요약 그림은 오늘 본문에 대한 설명이라 본문보다 먼저 둔다 */}
          <YoutubeVideo />

          <SummaryImg />

          {/* id="verses": 이어 읽기 스크롤과 책갈피 표시가 본문 위치를 찾는 기준 */}
          <div id="verses">
            <Verses />
          </div>

          {/* 화면 오른쪽 끝 책갈피 선 */}
          <VerseMarks />

          <RecordForm />

          <MyWordsDialog />

          <ScrollUpButton />

          <TodayCount />
        </>
      ) : (
        <>
          <CalendarSkeleton />
          <VersesSkeleton />
        </>
      )}

      {/* 이름과 사용법 버튼은 일정을 불러오는 동안에도 누를 수 있다 */}
      <LoginDialog />
      <HelpDialog />
      {/* 헤더의 받은 기도 버튼으로 열려 일정을 불러오는 동안에도 둔다 */}
      <PrayersForMeDialog />
    </div>
  );
}
