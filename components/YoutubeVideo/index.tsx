"use client";

import { usePlans } from "@/stores/plan";

export const YoutubeVideo = () => {
  const { currentPlan } = usePlans();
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
