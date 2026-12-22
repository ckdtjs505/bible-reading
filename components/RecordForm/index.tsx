"use client";

import { useEffect, useRef, useState } from "react";
import MyMessage from "./MyMessage";
import PrayerField from "./PrayerField";
import RecordSheet, { type CopyResult } from "./RecordSheet";
import { useReadRecords } from "@/hooks/useReadRecords";
import { useUnseenPrayers } from "@/hooks/useUnseenPrayers";
import useStore from "@/hooks/useStore";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { getLocalStorage, setLocalStorage } from "@/lib/localstorage";
import { formatMyMessage, formatRecordText } from "@/lib/recordText";
import { saveRecord } from "@/lib/records-api";
import useDialogStore from "@/stores/dialogStore";
import { usePlans } from "@/stores/plan";
import { usePrayerDraft } from "@/stores/prayerDraft";
import { usePickedVerses } from "@/stores/pickedVerses";
import useUserInfo, { readKey } from "@/stores/userInfo";

// noMessage: 담은 구절 없이 기록하려 했다
type SaveStatus = "idle" | "saving" | "noMessage";

// 그날 담은 말씀과 기도를 기록하고 카톡에 보낼 글을 복사한다
const RecordForm = () => {
  const { currentPlan } = usePlans();
  const { verses: pickedVerses } = usePickedVerses();
  const { openDialog } = useDialogStore();
  const userName = useStore(useUserInfo, (state) => state.userName);
  const { addCompletedIndexList } = useUserInfo();
  useReadRecords();
  const { unseen } = useUnseenPrayers();

  const [isShowPrayForUser, setIsShowPrayForUser] = useState(false);
  const [isShowPray, setIsShowPray] = useState(false);
  // 날짜별로 쓰던 기도를 저장해 새로고침하거나 다른 날로 옮겨도 섞이지 않게 한다
  const { drafts, setDraft } = usePrayerDraft();
  const { prayForUser = "", prayForName = "", pray = "" } = (currentPlan && drafts[currentPlan.date]) || {};

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  // 값이 있으면 기록 완료 창이 열린다
  const [copyResult, setCopyResult] = useState<CopyResult | null>(null);
  const [recordText, setRecordText] = useState("");
  // 기록 실패 안내. 놓치면 기록된 줄 알 수 있어 다시 누를 때까지 남긴다
  const [toast, setToast] = useState("");
  const myMessageRef = useRef<HTMLDivElement>(null);

  // 다른 날을 보거나 이름을 바꾸면 이전 기록 결과 안내는 지운다
  useEffect(() => {
    setSaveStatus("idle");
    setCopyResult(null);
    setToast("");
  }, [currentPlan?.index, userName]);

  useEffect(() => {
    setIsShowPrayForUser(getLocalStorage<boolean>("isShowPlayForUserCheckBox") || false);
    setIsShowPray(getLocalStorage<boolean>("isShowPray") || false);
  }, []);

  if (!currentPlan) return <div className="border-t border-border" />;

  const verses = pickedVerses[currentPlan.date] ?? [];
  const day = Number(currentPlan.daycount || 0);
  const isSaving = saveStatus === "saving";

  const togglePrayForUser = () => {
    setLocalStorage("isShowPlayForUserCheckBox", !isShowPrayForUser);
    setIsShowPrayForUser(!isShowPrayForUser);
  };

  const togglePray = () => {
    setLocalStorage("isShowPray", !isShowPray);
    setIsShowPray(!isShowPray);
  };

  const save = async () => {
    if (isSaving) return;
    if (!userName) {
      openDialog("login");
      return;
    }
    setToast("");
    // 말씀 없이 '완료'만 단톡방에 올라가지 않게, 구절을 하나 이상 담아야 기록한다
    if (verses.length === 0) {
      setSaveStatus("noMessage");
      // 빠진 말씀 칸이 화면 밖일 수 있어 보이는 자리로 데려간다
      myMessageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    const myMessage = formatMyMessage(verses);
    const text = formatRecordText({
      name: userName,
      day,
      myMessage,
      prayForUser: isShowPrayForUser ? prayForUser : null,
      pray: isShowPray ? pray : null,
    });
    setRecordText(text);
    setSaveStatus("saving");

    // 복사는 사용자 클릭 직후에 시작해야 브라우저가 허용하므로 기록 요청보다 먼저 시작한다
    const copying = copyText(text);
    const saving = saveRecord({
      name: userName,
      pray: isShowPray ? pray : "",
      myMessage,
      prayForUser: isShowPrayForUser ? prayForUser : "",
      prayForName: isShowPrayForUser ? prayForName : "",
      year: currentPlan.date.split("-")[0],
      index: currentPlan.index,
    });
    const [copied, saved] = await Promise.allSettled([copying, saving]);

    setSaveStatus("idle");
    if (saved.status === "rejected") {
      setToast("기록이 되지 않았어요. 인터넷 연결을 확인하고 '기록하고 복사하기'를 다시 눌러 주세요.");
      return;
    }
    addCompletedIndexList(readKey(currentPlan.date, currentPlan.index));
    track({ name: "record_saved" });
    setCopyResult(copied.status === "fulfilled" ? "copied" : "failed");
  };

  return (
    <div className="border-t border-border">
      <div id="userContent" className="ph-no-capture px-4 py-5">
        {/* 카톡에 붙여넣을 글과 같은 모양으로 미리 보여준다 */}
        <div
          id="submitdata"
          className="space-y-5 rounded-md bg-surface-muted p-4 text-base leading-relaxed"
        >
          <PrayerField
            id="prayForUserText"
            label="💝 앞사람을 위한 기도"
            isOpen={isShowPrayForUser}
            onToggle={togglePrayForUser}
            value={prayForUser}
            onChange={(text) => setDraft(currentPlan.date, { prayForUser: text })}
            extra={
              <button
                id="openPrayersForMe"
                type="button"
                onClick={() => openDialog("prayersForMe")}
                className="min-h-11 px-1 text-sm text-muted underline underline-offset-4 hover:text-foreground"
              >
                받은 기도
                {unseen.length > 0 && (
                  <span className="ml-1 inline-block rounded-full bg-primary px-1.5 font-semibold text-on-primary">
                    {unseen.length}
                    <span className="sr-only">개 새 기도</span>
                  </span>
                )}
              </button>
            }
            toName={{
              value: prayForName,
              onChange: (name) => setDraft(currentPlan.date, { prayForName: name }),
            }}
          />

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
            <MyMessage verses={verses} isMissing={saveStatus === "noMessage"} />
          </div>

          <PrayerField
            id="pray"
            label="🙏 한줄기도"
            isOpen={isShowPray}
            onToggle={togglePray}
            value={pray}
            onChange={(text) => setDraft(currentPlan.date, { pray: text })}
          />

          <p>
            제 <span id="day">{day}</span>일차 완료했습니다.
          </p>
          <div className="relative text-center">
            {/* 자리를 차지하지 않게 버튼 위에 겹쳐 띄운다 */}
            <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-full z-20 mb-2">
              {toast && (
                <p className="rounded-md bg-foreground p-3 text-base font-semibold text-surface shadow-lg [word-break:keep-all]">
                  {toast}
                </p>
              )}
            </div>
            <button
              id="saveButton"
              className="min-h-12 min-w-48 rounded-md bg-primary px-6 text-lg font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70"
              type="button"
              onClick={save}
              disabled={isSaving}
              aria-busy={isSaving}
            >
              {isSaving ? "기록하는 중…" : "기록하고 복사하기"}
            </button>
          </div>
        </div>
        <RecordSheet
          copyResult={copyResult}
          day={day}
          text={recordText}
          onCopyResult={setCopyResult}
          onClose={() => setCopyResult(null)}
        />
      </div>
    </div>
  );
};

export default RecordForm;
