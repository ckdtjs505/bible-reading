"use client";

import Calendar from "@/components/Calendar";
import Header from "@/components/Header";
import HelpDialog from "@/components/dialogs/HelpDialog";
import LoadError from "@/components/LoadError";
import LoginDialog from "@/components/dialogs/LoginDialog";
import MyWordsDialog from "@/components/dialogs/MyWordsDialog";
import PrayersForMeDialog from "@/components/dialogs/PrayersForMeDialog";
import PrayerNotice from "@/components/PrayerNotice";
import RecordForm from "@/components/RecordForm";
import ScrollButton from "@/components/ScrollUpButton";
import { CalendarSkeleton, VersesSkeleton } from "@/components/Skeletons";
import SummaryImg from "@/components/SummaryImg";
import TodayCount from "@/components/TodayCount";
import Verses from "@/components/Verses";
import VerseMarks from "@/components/VerseMarks";
import { YoutubeVideo } from "@/components/YoutubeVideo";
import { useSchedules } from "@/hooks/useSchedules";

export default function Home() {
  const currentYear = new Date().getFullYear().toString();
  const { data: schedules, isError, refetch } = useSchedules(currentYear);

  if (!schedules && isError) {
    return <LoadError message="읽기 일정을 불러오지 못했어요" onRetry={refetch} />;
  }

  return (
    // 넓은 화면에서는 달력부터 기도까지 같은 폭의 한 열로 가운데 둔다. 본문 한 줄이 너무 길지 않은 폭이다
    <div className="mx-auto max-w-2xl">
      <Header />

      {schedules ? (
        <>
          <Calendar></Calendar>

          {/* 영상과 요약 그림은 오늘 본문에 대한 설명이라 본문보다 먼저 둔다 */}
          <YoutubeVideo />

          <SummaryImg />

          <div id="verses">
            <Verses />
          </div>

          <VerseMarks />

          <RecordForm />

          <MyWordsDialog />

          <PrayersForMeDialog />

          <PrayerNotice />

          <ScrollButton />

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
    </div>
  );
}
