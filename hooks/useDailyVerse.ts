import { getDailyVerse } from "@/app/actions/bible";
import type { Bible } from "@/stores/verses";
import { Plan, Verse } from "@/type/biblePlan";
import { useQuery } from "@tanstack/react-query";

// 책 한 권 분량의 본문
export interface DailyVerseData {
    book: string;
    verses: Verse[];
}

// 그날 분량의 본문을 고른 번역본으로 가져온다. 여러 권이면 책마다 하나씩 받아 순서대로 묶는다
export const useDailyVerse = (
    currentPlan: Plan | null | undefined,
    bibleVersion: Bible = "revised"
) => {
    return useQuery({
        // 날짜나 번역본이 바뀌면 새로 받는다
        queryKey: ["dailyVerse", currentPlan?.date, bibleVersion],
        queryFn: async (): Promise<DailyVerseData[]> => {
            if (!currentPlan) return [];

            const promises = currentPlan.verseRange.map(async ({ book, start, end }) => {
                // 서버 액션: 큰 성경 배열은 서버에만 두고 필요한 장만 받아 온다
                const verses = await getDailyVerse({
                    book,
                    start,
                    end,
                    bible: bibleVersion,
                });
                return {
                    book,
                    verses,
                };
            });

            return Promise.all(promises);
        },
        enabled: !!currentPlan, // 읽을 분량이 있을 때만 부른다
        staleTime: Infinity, // 성경 본문은 바뀌지 않으므로 한 번 받으면 다시 받지 않는다
    });
};
