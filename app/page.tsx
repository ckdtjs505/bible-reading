"use client";

import Calendar from "@/components/Calendar";
import LoadError from "@/components/LoadError";
import LoginDialog from "@/components/LoginDialog";
import MyWordsDialog from "@/components/MyWordsDialog";
import PrayerJournal from "@/components/PrayerJournal";
import ScrollButton from "@/components/ScrollUpButton";
import { CalendarSkeleton, VersesSkeleton } from "@/components/Skeletons";
import SummeryImg from "@/components/summeryImg";
import TodayReading from "@/components/TodayReading";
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
    <>
      <TodayReading />

      {schedules ? (
        <>
          <Calendar></Calendar>

          {/* 영상과 요약 그림은 오늘 본문에 대한 설명이라 본문보다 먼저 둔다 */}
          <YoutubeVideo />

          <SummeryImg />

          <div id="verses">
            <Verses />
          </div>

          <VerseMarks />

          <PrayerJournal />

          <MyWordsDialog />

          <ScrollButton />
        </>
      ) : (
        <>
          <CalendarSkeleton />
          <VersesSkeleton />
        </>
      )}

      {/* 이름 버튼은 일정을 불러오는 동안에도 누를 수 있다 */}
      <LoginDialog />
    </>
  );
}
