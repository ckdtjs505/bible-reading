"use client";

import { usePlanStore } from "@/stores/planStore";

// 그날 해설 영상. 일정에 유튜브 영상 id(videoId)가 있는 날만 보인다
const YoutubeVideo = () => {
  const { currentPlan } = usePlanStore();
  return (
    currentPlan?.videoId && (
      <div className="p-4">
        <iframe
          className="mx-auto block aspect-video w-full max-w-[35rem]"
          src={`https://www.youtube.com/embed/${currentPlan.videoId}`}
          title="오늘의 성경 해설 영상"
          allowFullScreen
        ></iframe>
      </div>
    )
  );
};

export default YoutubeVideo;
