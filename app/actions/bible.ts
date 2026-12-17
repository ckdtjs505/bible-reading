"use server";

import { bible as koreanBible } from "@/constants/bible";
import { bookKeyNumber } from "@/constants/bibleNumber";
import { newBible } from "@/constants/newBible";
import { newHangleBible } from "@/constants/newHangulBible";
import { Verse } from "@/type/biblePlan";

type DailyVerseParams = {
    book: string;
    start: number;
    end: number;
    bible: string;
};

export const getDailyVerse = async ({ bible, book, start, end }: DailyVerseParams): Promise<Verse[]> => {
    const bookNumber = bookKeyNumber(book);
    const verses = bible === "woorimal" ? koreanBible : bible === "newHangul" ? newHangleBible : newBible;

    return verses
        .filter((v) => Number(v.book) === bookNumber && start <= Number(v.chapter) && Number(v.chapter) <= end)
        .map(({ chapter, verse, content }) => ({
            chapter: Number(chapter),
            verse: Number(verse),
            message: content,
        }));
};
