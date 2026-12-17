import { getDailyVerse } from "@/app/actions/bible";
import type { Bible } from "@/stores/verses";
import { Plan, Verse } from "@/type/biblePlan";
import { useQuery } from "@tanstack/react-query";

export interface DailyVerseData {
    book: string;
    verses: Verse[];
}

export const useDailyVerse = (
    currentPlan: Plan | null | undefined,
    bibleVersion: Bible = "revised"
) => {
    return useQuery({
        queryKey: ["dailyVerse", currentPlan?.date, bibleVersion],
        queryFn: async (): Promise<DailyVerseData[]> => {
            if (!currentPlan) return [];

            const promises = currentPlan.verseRange.map(async ({ book, start, end }) => {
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
        enabled: !!currentPlan, // Only fetch if there is a plan
        staleTime: Infinity, // Bible verses don't change
    });
};
