"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { DEFAULT_THEME, themes } from "@/app/themes";
import { DEFAULT_FONT, fonts } from "@/app/fonts";
import { MAX_FONT_LEVEL, fontLevels, useFontLevel } from "@/stores/font";
import useBibleSettings, { type Bible } from "@/stores/bibleSettings";
import { Ribbon } from "@/components/VerseMarks";

type Props = {
  open: boolean;
  onClose: () => void;
  // 듣는 중에는 번역본을 바꾸지 못한다
  bibleLocked: boolean;
};

// 미리보기 본문(창세기 1:1, 1:3). 본문 상수는 커서 클라이언트에서 불러오지 않고 두 절만 옮겨 둔다
const PREVIEW: Record<Bible, [string, string]> = {
  revised: ["태초에 하나님이 천지를 창조하시니라", "하나님이 이르시되 빛이 있으라 하시니 빛이 있었고"],
  woorimal: ["하나님께서 태초에 하늘과 땅을 창조하셨습니다.", "하나님께서 말씀하시기를 “빛이 있으라” 하시니 빛이 생겼습니다."],
  newHangul: ["처음에 하나님이 하늘과 땅을 창조하셨다.", "하나님이 말씀하셨다. “빛이 생기기를!” 그러자 빛이 생겼다."],
};

// 창 안에서 고르는 중인 값. '적용' 전까지는 여기에만 있다
type Draft = {
  bible: Bible;
  level: number;
  theme: string;
  font: string;
  showShared: boolean;
  showFootprints: boolean;
  showMarks: boolean;
  showTodayCount: boolean;
};

// 테마가 밝은지 어두운지(light/dark)
const schemeOf = (id: string) => themes.find((t) => t.id === id)?.scheme ?? "light";

// 지금 설정을 읽는다. 테마·글꼴은 layout의 스크립트가 <html>에 붙여 둔 값이다
const readCurrent = (): Draft => {
  const { bible, showShared, showFootprints, showMarks, showTodayCount } = useBibleSettings.getState();
  const { dataset } = document.documentElement;
  return {
    bible,
    level: useFontLevel.getState().level,
    theme: dataset.theme ?? DEFAULT_THEME,
    font: dataset.font ?? DEFAULT_FONT,
    // 예전에 저장돼 값이 없으면(undefined) 켜진 것으로 본다
    showShared: showShared !== false,
    showFootprints: showFootprints !== false,
    showMarks: showMarks !== false,
    showTodayCount: showTodayCount !== false,
  };
};

// 고른 값을 화면에 반영한다. 테마 저장 키는 sonia-ui와 같은 "theme"
const applyDraft = (draft: Draft, bibleLocked: boolean) => {
  // <html data-theme data-scheme data-font>를 바꾸면 CSS가 곧바로 색과 글꼴을 바꾼다
  const { dataset } = document.documentElement;
  dataset.theme = draft.theme;
  dataset.scheme = schemeOf(draft.theme);
  dataset.font = draft.font;
  try {
    localStorage.setItem("theme", draft.theme);
    localStorage.setItem("font", draft.font);
  } catch {} // 저장이 막혀도 이번 화면에는 반영된다
  useFontLevel.getState().setFontLevel(draft.level);
  useBibleSettings.setState({
    showShared: draft.showShared,
    showFootprints: draft.showFootprints,
    showMarks: draft.showMarks,
    showTodayCount: draft.showTodayCount,
    ...(bibleLocked ? {} : { bible: draft.bible }), // 듣는 중이면 번역본은 그대로
  });
};

// 한 번 정하면 잘 안 바꾸는 성경 보기 설정. 바꾼 값은 미리보기에만 보이다가 "적용"을 눌러야 화면에 들어간다.
// 기도 칸처럼 복사 글에 들어가는 설정은 여기 두지 않는다
const BibleSettingsDialog = ({ open, onClose, bibleLocked }: Props) => {
  const [draft, setDraft] = useState<Draft | null>(null);
  // 열 때마다 지금 설정에서 시작하고, 닫으면 고르던 값을 버린다
  useEffect(() => {
    setDraft(open ? readCurrent() : null);
  }, [open]);
  const change = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d)); // 바꾼 칸만 덮어쓴다

  // 글자 크기 버튼과 고르는 칸의 공통 모양
  const sizeButton =
    "min-h-11 w-12 border border-border text-center text-base transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40";
  const choice = (selected: boolean) =>
    `flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-md border-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
      selected ? "border-primary font-bold" : "border-border"
    }`;

  return (
    // 바깥을 누르거나 Esc를 누르면 취소와 같다
    <Dialog open={open} as="div" onClose={onClose} className="relative z-50 focus:outline-none">
      {/* 뒤를 가리는 막은 어느 테마든 검게 */}
      <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-xl border bg-surface p-5 text-foreground">
            <DialogTitle className="text-lg font-bold">성경 설정</DialogTitle>

            {draft && (
              <>
                {/* 아래에서 고르는 값이 바로 보이도록 위에 붙여 둔다. 고른 테마·글꼴을 이 상자에만 입힌다.
                    높이는 고정: 글자 크기를 연달아 누를 때 아래 버튼이 밀려 잘못 눌리지 않게. 넘치는 글은 스크롤 없이 잘라 낸다 */}
                <section
                  aria-label="미리보기"
                  className="sticky top-0 z-10 -mx-5 mt-2 border-b border-border bg-surface px-5 pb-3 pt-2"
                >
                  <p className="text-xs text-muted">미리보기 · 적용을 눌러야 바뀌어요</p>
                  <div
                    aria-hidden
                    data-theme={draft.theme}
                    data-scheme={schemeOf(draft.theme)}
                    data-font={draft.font}
                    className={`bible-text ${fontLevels[draft.level]} mt-1 h-[clamp(8rem,24vh,11rem)] overflow-hidden rounded-md border border-border bg-background py-3 pl-3 pr-5 text-foreground`}
                  >
                    {/* 본문(Verses)과 같은 모양: 1:1은 지난해 발자국, 1:3은 오늘 담은 구절과 책갈피. 날짜는 보기용 */}
                    <div className="font-bold">1장</div>
                    <p>
                      <span
                        className={
                          draft.showFootprints
                            ? "underline decoration-dotted decoration-primary decoration-2 underline-offset-[0.3em]"
                            : ""
                        }
                      >
                        <span className="verse-number">1</span>
                        {PREVIEW[draft.bible][0]}
                      </span>
                    </p>
                    {draft.showFootprints && (
                      <p className="mt-1 text-[0.7em] leading-snug text-primary">
                        {new Date().getFullYear() - 1}년 12월의 나도 여기 머물렀어요
                      </p>
                    )}
                    <p className="relative mt-2">
                      {draft.showMarks && (
                        <span className="absolute -right-5 top-2">
                          <Ribbon />
                        </span>
                      )}
                      <span className="select">
                        <span className="verse-number">3</span>
                        {PREVIEW[draft.bible][1]}
                      </span>
                    </p>
                  </div>
                </section>

                <div className="mt-3 space-y-3 text-sm">
                  {/* 창이 한 화면에 들어가도록 번역본과 글자 크기를 한 줄에 둔다 */}
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <label htmlFor="bibleType" className="text-muted">
                        번역본
                      </label>
                      {/* 글자가 16px보다 작으면 아이폰이 누를 때 화면을 확대한다 */}
                      <select
                        id="bibleType"
                        className="mt-1 block min-h-11 w-full cursor-pointer rounded-md border border-muted bg-surface px-2 text-base disabled:cursor-not-allowed disabled:opacity-50"
                        value={draft.bible}
                        disabled={bibleLocked}
                        onChange={(e) => change({ bible: e.target.value as Bible })}
                      >
                        <option value="revised">개역개정</option>
                        <option value="woorimal">우리말 성경</option>
                        <option value="newHangul">새한글 성경</option>
                      </select>
                      {bibleLocked && <p className="mt-1 text-xs text-muted">듣기를 멈추면 바꿀 수 있어요.</p>}
                    </div>

                    <div>
                      <p id="fontSizeTitle" className="text-muted">
                        글자 크기
                      </p>
                      <div role="group" aria-labelledby="fontSizeTitle" className="mt-1 flex">
                        <button
                          id="smaller"
                          aria-label="글자 작게"
                          className={`${sizeButton} rounded-l-md`}
                          disabled={draft.level <= 0}
                          onClick={() => change({ level: draft.level - 1 })}
                        >
                          가−
                        </button>
                        <button
                          id="larger"
                          aria-label="글자 크게"
                          className={`${sizeButton} -ml-px rounded-r-md`}
                          disabled={draft.level >= MAX_FONT_LEVEL}
                          onClick={() => change({ level: draft.level + 1 })}
                        >
                          가+
                        </button>
                      </div>
                    </div>
                  </div>

                  <fieldset>
                    <legend className="text-muted">테마 (화면 전체)</legend>
                    <div className="mt-1 grid grid-cols-3 gap-2">
                      {themes.map(({ id, name }) => (
                        // 칸마다 그 테마를 입혀 보여 준다. 고른 칸은 파란 테두리와 굵은 글자로 알린다
                        <label key={id} data-theme={id} className={`${choice(draft.theme === id)} bg-background text-sm text-foreground`}>
                          <input
                            type="radio"
                            name="theme"
                            value={id}
                            checked={draft.theme === id}
                            onChange={() => change({ theme: id })}
                            className="sr-only"
                          />
                          <span className="flex items-center gap-1.5">
                            <span className="size-3 rounded-full bg-primary" aria-hidden />
                            {name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="text-muted">본문 글꼴</legend>
                    <div className="mt-1 grid grid-cols-3 gap-2">
                      {fonts.map(({ id, name, font: { style } }) => (
                        // 칸마다 그 글꼴로 보여 준다
                        <label key={id} style={{ fontFamily: style.fontFamily }} className={`${choice(draft.font === id)} text-sm`}>
                          <input
                            type="radio"
                            name="font"
                            value={id}
                            checked={draft.font === id}
                            onChange={() => change({ font: id })}
                            className="sr-only"
                          />
                          {name}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="text-muted">함께 보기</legend>
                    {/* 테마·글꼴과 같은 칸 모양. 모두 따로 켜고 끄는 칸이라 checkbox다 */}
                    <div className="mt-1 grid grid-cols-2 gap-2">
                      {[
                        { label: "👥 함께 머문 사람", key: "showShared" as const },
                        { label: "👣 지난해 발자국", key: "showFootprints" as const },
                        { label: "🔖 책갈피", key: "showMarks" as const },
                        { label: "📅 오늘 진행한 인원", key: "showTodayCount" as const },
                      ].map(({ label, key }) => (
                        <label key={key} className={`${choice(draft[key])} px-1 text-center text-sm [word-break:keep-all]`}>
                          <input
                            type="checkbox"
                            checked={draft[key]}
                            onChange={() => change({ [key]: !draft[key] })}
                            className="sr-only"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              </>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-10 flex-1 rounded-md border border-muted px-4 text-sm transition hover:bg-surface-muted"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  if (draft) applyDraft(draft, bibleLocked);
                  onClose();
                }}
                className="min-h-10 flex-[2] rounded-md bg-primary px-4 text-sm font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                적용
              </button>
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default BibleSettingsDialog;
