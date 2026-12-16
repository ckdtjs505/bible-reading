"use client";

import { getReadIndexes, saveRecord } from "@/lib/records-api";
import { usePlans } from "@/stores/plan";
import { useReceivedMessages } from "@/stores/todayMessage";
import useUserInfo, { readKey } from "@/stores/userInfo";
import useStore from "@/stores/useStore";
import { getLocalStorage, setLocalStorage } from "@/utils/localstorage";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import useDialogStore from "@/stores/dialogStore";

import { bookKeyNumber } from "@/constants/bibleNumber";
import { track } from "@/lib/analytics";
import { nextMissed } from "@/lib/planDays";
import { formatMonthDay, openPlanAndScroll, useCatchUp } from "@/hooks/useCatchUp";

type SaveStatus = "idle" | "saving" | "done" | "copyFailed" | "noMessage";
// 잠깐 떴다 사라진다. stays면 다시 누를 때까지 남는다(놓치면 기록된 줄 아는 안내)
type Toast = { text: string; stays?: boolean };
const TOAST_MS = 5000;

// 카카오톡 인앱 브라우저 등 Clipboard API가 막힌 곳을 위해 execCommand로 한 번 더 시도한다
const copyText = async (text: string) => {
  try {
    // 권한 창 등으로 writeText가 끝나지 않으면 "기록하는 중"에 갇히므로 2초에서 끊는다
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) => setTimeout(() => reject(new Error("copy timeout")), 2000)),
    ]);
    return;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    if (!ok) throw new Error("copy failed");
  }
};

const PrayerJournal = () => {
  const { currentPlan, isCatchingUp, setCurrentPlan, startCatchUp } = usePlans();
  const catchUp = useCatchUp();
  const { messages } = useReceivedMessages();
  const { openDialog } = useDialogStore();

  const userName = useStore(useUserInfo, (state) => state.userName);
  const hasHydrated = useStore(useUserInfo, (state) => state._hasHydrated);
  const { addCompletedIndexList, setCompletedIndexList } = useUserInfo();
  const [isShowPlayForUserCheckBox, setIsShowPlayForUserCheckBox] =
    useState(false);

  const router = useRouter();
  const [isShowPray, setIsShowPray] = useState(false);
  const [prayForUser, setPrayForUser] = useState("");
  const [pray, setPray] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastCopyData, setLastCopyData] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const myMessageRef = useRef<HTMLDivElement>(null);

  // 화면 밖일 수 있어 보이는 자리로 데려간다. 빠진 말씀은 그 칸으로, 기록한 뒤에는 다음 버튼으로
  const scrollToShow = (ref: typeof actionsRef) =>
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  useEffect(() => {
    if (saveStatus === "noMessage") scrollToShow(myMessageRef);
    else if (saveStatus === "done" || saveStatus === "copyFailed") scrollToShow(actionsRef);
  }, [saveStatus]);

  useEffect(() => {
    if (!toast || toast.stays) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // 다른 날을 보거나 이름을 바꾸면 이전 기록 결과 안내는 지운다
  useEffect(() => {
    setSaveStatus("idle");
    setToast(null);
  }, [currentPlan?.index, userName]);

  // 기록한 뒤 글을 고치면 다시 기록할 수 있게 '기록하고 복사하기'로 돌려놓는다
  useEffect(() => {
    setSaveStatus((status) => (status === "done" || status === "copyFailed" ? "idle" : status));
  }, [messages, pray, prayForUser, isShowPray, isShowPlayForUserCheckBox]);

  const formatDay = (daycount: number): number => {
    return daycount;
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsShowPlayForUserCheckBox(
        getLocalStorage<boolean>("isShowPlayForUserCheckBox") || false,
      );
      setIsShowPray(getLocalStorage<boolean>("isShowPray") || false);
    }
  }, []);

  useEffect(() => {
    // 이름이 없으면 창을 띄우지 않는다: 처음 온 사람도 오늘 분량부터 보고, 이름은 저장할 때 받는다
    if (hasHydrated && userName) {
      // 불러오는 사이 이름을 바꾸면 앞사람의 늦은 응답은 버린다
      let isStale = false;
      const fetchData = async () => {
        try {
          // 달력을 넘겨 보는 작년·내년 기록도 함께 불러온다
          const thisYear = new Date().getFullYear();
          const years = [thisYear - 1, thisYear, thisYear + 1].map(String);
          const lists = await Promise.all(years.map((year) => getReadIndexes(userName, year)));
          if (!isStale)
            setCompletedIndexList(lists.flatMap((indexes, i) => indexes.map((index) => readKey(years[i], index))));
        } catch (err) {
          console.log(err);
        }
      };

      fetchData();
      return () => {
        isStale = true;
      };
    }
  }, [userName, router, hasHydrated, setCompletedIndexList]);

  const currentMessages = currentPlan ? (messages[currentPlan.date] || []) : [];

  const groupedMessages = currentMessages.reduce((acc, message) => {
    if (!acc[message.book]) {
      acc[message.book] = [];
    }
    acc[message.book].push(message);
    return acc;
  }, {} as Record<string, typeof currentMessages>);

  const sortedMessageEntries = Object.entries(groupedMessages).sort(
    ([bookA], [bookB]) => bookKeyNumber(bookA) - bookKeyNumber(bookB),
  );

  sortedMessageEntries.forEach(([, msgs]) => {
    msgs.sort((a, b) => {
      if (a.chapter !== b.chapter) {
        return a.chapter - b.chapter;
      }
      return a.verse - b.verse;
    });
  });


  const handleSaveButton = async () => {
    if (!currentPlan || saveStatus === "saving") return;
    if (!userName) {
      setToast({ text: "이름을 먼저 입력해 주세요.", stays: true });
      openDialog("login");
      return;
    }
    const myMessage = sortedMessageEntries
      .map(([book, msgs]) => {
        const verses = msgs.map(({ chapter, verse, content }) => `${chapter}:${verse} ${content}`).join("\n");
        return `${book}\n${verses}`;
      })
      .join("\n\n") || "";
    // 말씀 없이 '완료'만 단톡방에 올라가지 않게, 구절을 하나 이상 담아야 기록한다
    if (!myMessage) {
      setSaveStatus("noMessage");
      setToast({ text: "아직 기록되지 않았어요. 본문에서 마음에 닿은 구절을 먼저 눌러 담아 주세요." });
      scrollToShow(myMessageRef); // 이미 noMessage면 위 effect가 다시 돌지 않는다
      return;
    }
    const copyData =
      (isShowPlayForUserCheckBox
        ? `💝앞사람을  위한 기도 \n${prayForUser}\n\n`
        : "") +
      `🌸 이름 : ${userName} \n\n` +
      `📖 오늘 내게 주신 말씀 \n${myMessage}\n\n` +
      (isShowPray ? `🙏 한줄기도 \n${pray} \n\n` : "") +
      `제 ${formatDay(Number(currentPlan.daycount))}일차 완료했습니다.`;

    setLastCopyData(copyData);
    setSaveStatus("saving");
    setToast(null);

    // 복사는 사용자 클릭 직후에 시작해야 브라우저가 허용하므로 기록 요청보다 먼저 시작한다
    const copying = copyText(copyData);
    const saving = saveRecord({
      name: userName,
      pray: pray,
      myMessage: myMessage,
      prayForUser: prayForUser,
      year: currentPlan.date.split("-")[0],
      index: currentPlan.index,
    });

    const [copied, saved] = await Promise.allSettled([copying, saving]);

    if (saved.status === "rejected") {
      setSaveStatus("idle");
      setToast({
        text: "기록이 되지 않았어요. 인터넷 연결을 확인하고 '기록하고 복사하기'를 다시 눌러 주세요.",
        stays: true,
      });
      return;
    }
    addCompletedIndexList(readKey(currentPlan.date, currentPlan.index));
    track({ name: "record_saved" });
    if (copied.status === "fulfilled") {
      setSaveStatus("done");
      setToast({
        text: `✓ 제 ${day}일차 기록 완료! ${canShare ? "글이 복사됐어요." : "복사된 글을 카톡 단톡방에 붙여넣어 주세요."}`,
      });
    } else {
      setSaveStatus("copyFailed");
      setToast({
        text: `✓ 제 ${day}일차 기록은 완료됐어요. 글 복사가 안 돼서, '${canShare ? "카톡으로 보내기" : "다시 복사하기"}'를 눌러 주세요.`,
      });
    }
  };

  const handleRetryCopy = async () => {
    track({ name: "share_clicked", method: "copy" });
    try {
      await copyText(lastCopyData);
      setSaveStatus("done");
      setToast({ text: "✓ 글이 복사됐어요. 카톡 단톡방에 붙여넣어 주세요." });
    } catch {
      setToast({ text: "글 복사가 안 됐어요. 다시 눌러 주세요." });
    }
  };

  // 공유창에서 카톡 단톡방을 바로 고르면 붙여넣기를 건너뛸 수 있다. 취소해도 이미 복사돼 있으니 오류는 넘긴다
  const handleShare = async () => {
    track({ name: "share_clicked", method: "share" });
    try {
      await navigator.share({ text: lastCopyData });
    } catch {}
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const day = formatDay(Number(currentPlan?.daycount || 0));
  const isSaved = saveStatus === "done" || saveStatus === "copyFailed";

  // 기록 뒤: 이어 읽는 중이면 다음 갈 곳을 고르게 하고, 아니면 밀린 날이 있을 때 이어 읽기를 권한다
  const afterRecord = isSaved && currentPlan && catchUp ? catchUp : null;
  const nextPlan = afterRecord && currentPlan ? nextMissed(afterRecord.missed, currentPlan.date) : null;

  return (
    <div className="border-t border-border">
      {/* 한 번 정하면 거의 안 바꾸는 설정이라 작고 조용하게, 두 항목을 한 줄에 */}
      <section className="px-4 pt-3 pb-1" aria-labelledby="journalSettingTitle">
        <h2 id="journalSettingTitle" className="text-sm text-muted">
          ✔️ 함온성 설정 (네모박스를 클릭하면 활성화됩니다)
        </h2>
        <div className="flex flex-wrap gap-x-5">
          {[
            {
              id: "prayForUserCheckBox",
              label: "💝 앞사람을 위한 기도",
              checked: isShowPlayForUserCheckBox,
              toggle: () =>
                setIsShowPlayForUserCheckBox((isShow: boolean) => {
                  setLocalStorage("isShowPlayForUserCheckBox", !isShow);
                  return !isShow;
                }),
            },
            {
              id: "prayCheckBox",
              label: "🙏 한줄기도",
              checked: isShowPray,
              toggle: () =>
                setIsShowPray((isShow: boolean) => {
                  setLocalStorage("isShowPray", !isShow);
                  return !isShow;
                }),
            },
          ].map(({ id, label, checked, toggle }) => (
            // 줄 전체(44px)를 눌러도 체크되도록 label로 감싼다
            <label
              key={id}
              htmlFor={id}
              className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground"
            >
              <input
                type="checkbox"
                id={id}
                className="size-5 accent-primary"
                checked={checked}
                onChange={toggle}
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      {currentPlan && (
        <div id="userContent" className="ph-no-capture border-t border-border px-4 py-5">
          {/* 카톡에 붙여넣을 글과 같은 모양으로 미리 보여준다 */}
          <div
            id="submitdata"
            className="space-y-5 rounded-md bg-surface-muted p-4 text-base leading-relaxed"
          >
            {isShowPlayForUserCheckBox && (
              <div id="prayForUser">
                <label htmlFor="prayForUserText" className="block">
                  💝앞사람을 위한 기도
                </label>
                <textarea
                  value={prayForUser}
                  id="prayForUserText"
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setPrayForUser(e.target.value)
                  }
                  className="mt-1 block h-20 w-full rounded-md border border-muted bg-surface p-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                ></textarea>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3">
              <span>
                🌸 이름 : <span id="name">{userName}</span>
              </span>
              <button
                id="changeName"
                type="button"
                onClick={() => openDialog("login")}
                className="min-h-11 px-1 text-sm text-muted underline underline-offset-4 hover:text-foreground"
              >
                이름 바꾸기
              </button>
            </div>

            <div ref={myMessageRef} className="scroll-my-6">
              {/* 담는 곳 옆에서 모아보기를 연다. 위 '이름 바꾸기'와 같은 모양 */}
              <div className="flex flex-wrap items-center gap-x-3">
                <span>📖 오늘 내게 주신 말씀</span>
                <button
                  id="openMyWords"
                  type="button"
                  onClick={() => openDialog("myWords")}
                  className="min-h-11 px-1 text-sm text-muted underline underline-offset-4 hover:text-foreground"
                >
                  모아보기
                </button>
              </div>
              <div id="myMessage">
                {/* 빠졌을 때도 같은 크기로 색만 바꿔 높이가 변하지 않게 한다 */}
                {sortedMessageEntries.length === 0 && (
                  <div className={`text-sm ${saveStatus === "noMessage" ? "font-bold text-danger" : "text-muted"}`}>
                    본문에서 마음에 닿은 구절을 누르면 여기에 담겨요.
                  </div>
                )}
                {sortedMessageEntries.map(([book, msgs], index) => (
                  <div key={index} className="mt-3 first:mt-0">
                    <div>{book}</div>
                    {msgs.map(({ chapter, verse, content }, vIndex) => (
                      <div key={vIndex}>
                        {chapter}:{verse} {content}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {isShowPray && (
              <div id="prayBox">
                <label htmlFor="pray" className="block">
                  🙏 한줄기도
                </label>
                <textarea
                  value={pray}
                  id="pray"
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setPray(e.target.value)
                  }
                  className="mt-1 block h-20 w-full rounded-md border border-muted bg-surface p-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                ></textarea>
              </div>
            )}

            <p>
              제 <span id="day">{formatDay(Number(currentPlan?.daycount || 0))}</span>일차 완료했습니다.
            </p>
          </div>
          {/* 기록 전후로 높이가 같다: 큰 버튼 한 자리와 다음 갈 곳 한 줄을 늘 비워 두고, 안내는 위에 겹쳐 띄운다 */}
          <div ref={actionsRef} className="relative mt-5 scroll-mb-6">
            <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-full z-20 mb-2">
              {toast && (
                <p className="rounded-md bg-foreground p-3 text-base font-semibold text-surface shadow-lg [word-break:keep-all]">
                  {toast.text}
                </p>
              )}
            </div>
            {isSaved && canShare ? (
              <button
                type="button"
                onClick={handleShare}
                className="min-h-14 w-full rounded-md px-4 text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 bg-[#FEE500] text-[#191919] focus-visible:outline-foreground"
              >
                카톡으로 보내기
              </button>
            ) : saveStatus === "copyFailed" ? (
              <button
                type="button"
                onClick={handleRetryCopy}
                className="min-h-14 w-full rounded-md px-4 text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 bg-primary text-on-primary hover:opacity-90 focus-visible:outline-primary"
              >
                다시 복사하기
              </button>
            ) : (
              <button
                id="saveButton"
                className="min-h-14 w-full rounded-md px-4 text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 bg-primary text-on-primary hover:opacity-90 focus-visible:outline-primary disabled:opacity-70"
                type="button"
                onClick={handleSaveButton}
                disabled={saveStatus === "saving"}
                aria-busy={saveStatus === "saving"}
              >
                {saveStatus === "saving" ? "기록하는 중…" : "기록하고 복사하기"}
              </button>
            )}
            <div className="mt-2 flex min-h-11 gap-2">
              {afterRecord && !isCatchingUp && afterRecord.missed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    track({ name: "catch_up_clicked", from: "after_record" });
                    openPlanAndScroll(() => startCatchUp(afterRecord.missed[0]));
                  }}
                  className="min-h-11 flex-1 rounded-md border border-primary bg-surface px-2 text-base font-semibold text-primary [word-break:keep-all] hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  지난 말씀 이어서 읽기 · <span className="whitespace-nowrap">{formatMonthDay(afterRecord.missed[0].date)}부터</span>
                </button>
              )}
              {afterRecord && isCatchingUp && (
                <>
                  {nextPlan && (
                    <button
                      type="button"
                      onClick={() => openPlanAndScroll(() => startCatchUp(nextPlan))}
                      className="min-h-11 flex-1 rounded-md border border-primary bg-surface px-2 text-base font-semibold text-primary [word-break:keep-all] hover:bg-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      다음 말씀 읽기
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      afterRecord.todayPlan
                        ? openPlanAndScroll(() => setCurrentPlan(afterRecord.todayPlan))
                        : (setCurrentPlan(null), window.scrollTo({ top: 0, behavior: "smooth" }))
                    }
                    className="min-h-11 flex-1 rounded-md px-2 text-base font-semibold text-foreground underline underline-offset-4 hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    오늘로 가기
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrayerJournal;
