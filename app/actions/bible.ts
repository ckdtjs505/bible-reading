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

// 서버 액션: 큰 성경 배열은 서버에만 두고, 책 하나의 start~end장 절만 골라 브라우저로 보낸다
export const getDailyVerse = async ({ bible, book, start, end }: DailyVerseParams): Promise<Verse[]> => {
    const bookNumber = bookKeyNumber(book); // 책 이름 → 성경 순서 번호
    // 번역본 고르기. 그 밖의 값(revised)은 개역개정 배열(newBible)
    const verses = bible === "woorimal" ? koreanBible : bible === "newHangul" ? newHangleBible : newBible;

    // 그 책의 start장부터 end장까지 절만 남기고, 화면에서 쓰는 모양으로 바꾼다
    return verses
        .filter((v) => Number(v.book) === bookNumber && start <= Number(v.chapter) && Number(v.chapter) <= end)
        .map(({ chapter, verse, content }) => ({
            chapter: Number(chapter),
            verse: Number(verse),
            message: content,
        }));
};
