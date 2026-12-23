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
  const { verses: pickedVerses } = usePickedVerses(); // 날짜별로 담은 구절
  const { openDialog } = useDialogStore();
  const userName = useStore(useUserInfo, (state) => state.userName);
  const { addCompletedIndexList } = useUserInfo();
  useReadRecords(); // 이름이 있으면 서버에서 읽은 날을 받아 둔다(달력·이어 읽기용)
  const { unseen } = useUnseenPrayers(); // '받은 기도' 옆 숫자

  // 기도 두 줄을 카톡 글에 넣는지. 고른 값은 이 기기에 남아 다음 날에도 이어진다
  const [isShowPrayForUser, setIsShowPrayForUser] = useState(false);
  const [isShowPray, setIsShowPray] = useState(false);
  // 날짜별로 쓰던 기도를 저장해 새로고침하거나 다른 날로 옮겨도 섞이지 않게 한다
  const { drafts, setDraft } = usePrayerDraft();
  const { prayForUser = "", prayForName = "", pray = "" } = (currentPlan && drafts[currentPlan.date]) || {};

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle"); // 기록 버튼 상태
  // 값이 있으면 기록 완료 창이 열린다
  const [copyResult, setCopyResult] = useState<CopyResult | null>(null);
  const [recordText, setRecordText] = useState(""); // 카톡에 보낼 글. 완료 창의 공유·다시 복사에 쓴다
  // 기록 실패 안내. 놓치면 기록된 줄 알 수 있어 다시 누를 때까지 남긴다
  const [toast, setToast] = useState("");
  const myMessageRef = useRef<HTMLDivElement>(null); // '오늘 내게 주신 말씀' 칸. 구절이 없을 때 여기로 스크롤한다

  // 다른 날을 보거나 이름을 바꾸면 이전 기록 결과 안내는 지운다
  useEffect(() => {
    setSaveStatus("idle");
    setCopyResult(null);
    setToast("");
  }, [currentPlan?.index, userName]);

  // 처음 그릴 때 이 기기에 저장해 둔 넣기/빼기 값을 읽는다. 키를 바꾸면 저장된 값이 사라지므로 키 이름의 Play 오타도 그대로 둔다
  useEffect(() => {
    setIsShowPrayForUser(getLocalStorage<boolean>("isShowPlayForUserCheckBox") || false);
    setIsShowPray(getLocalStorage<boolean>("isShowPray") || false);
  }, []);

  // 읽을 말씀이 없는 날은 폼 없이 구분선만
  if (!currentPlan) return <div className="border-t border-border" />;

  const verses = pickedVerses[currentPlan.date] ?? []; // 그날 담은 구절
  const day = Number(currentPlan.daycount || 0); // 몇 일차
  const isSaving = saveStatus === "saving";
  const myMessage = formatMyMessage(verses); // 서버에 저장할 '내 말씀' 글
  // 카톡 글. 빼 둔 기도 줄(null)은 글에서도 빠진다
  const text = formatRecordText({
    name: userName || "",
    day,
    myMessage,
    prayForUser: isShowPrayForUser ? prayForUser : null,
    pray: isShowPray ? pray : null,
  });

  // 넣기를 누르면 화면 값과 기기 저장값을 함께 바꾼다

  const togglePrayForUser = () => {
    setLocalStorage("isShowPlayForUserCheckBox", !isShowPrayForUser);
    setIsShowPrayForUser(!isShowPrayForUser);
  };

  const togglePray = () => {
    setLocalStorage("isShowPray", !isShowPray);
    setIsShowPray(!isShowPray);
  };

  // '기록하고 복사하기': 서버에 저장하고 카톡 글을 복사한 뒤 완료 창을 연다
  const save = async () => {
    if (isSaving) return; // 두 번 눌러도 한 번만
    // 이름이 없으면 먼저 이름을 받는다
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
    // 둘 중 하나가 실패해도 다른 하나의 결과는 받는다
    const [copied, saved] = await Promise.allSettled([copying, saving]);

    setSaveStatus("idle");
    // 저장이 안 됐으면 복사가 됐어도 완료 창을 열지 않는다
    if (saved.status === "rejected") {
      setToast("기록이 되지 않았어요. 인터넷 연결을 확인하고 '기록하고 복사하기'를 다시 눌러 주세요.");
      return;
    }
    addCompletedIndexList(readKey(currentPlan.date, currentPlan.index)); // 달력에 바로 읽음 표시
    track({ name: "record_saved" });
    // 완료 창을 연다. 복사 성공 여부에 따라 안내가 달라진다
    setCopyResult(copied.status === "fulfilled" ? "copied" : "failed");
  };

  return (
    <div className="border-t border-border">
      {/* ph-no-capture: 기도와 말씀 글은 통계로 보내지 않는다 */}
      <div id="userContent" className="ph-no-capture px-4 py-5">
        {/* 쓰는 곳: 카톡 글과 같은 순서로 칸을 둔다. 복사된 글 그대로는 기록 완료 창이 보여 준다 */}
        <div id="submitdata" className="space-y-5 rounded-md bg-surface-muted p-4 text-base leading-relaxed">
          <PrayerField
            id="prayForUserText"
            label="💝 앞사람을 위한 기도"
            isOpen={isShowPrayForUser}
            onToggle={togglePrayForUser}
            value={prayForUser}
            onChange={(text) => setDraft(currentPlan.date, { prayForUser: text })} // 치는 대로 초안에 저장
            // 받는 사람 이름도 초안에 저장
            toName={{
              value: prayForName,
              onChange: (name) => setDraft(currentPlan.date, { prayForName: name }),
            }}
            extra={
              <button id="openPrayersForMe" type="button" onClick={() => openDialog("prayersForMe")} className={linkClass}>
                받은 기도
                {unseen.length > 0 && (
                  <span className="ml-1 inline-block rounded-full bg-primary px-1.5 font-semibold text-on-primary">
                    {unseen.length}
                    <span className="sr-only">개 새 기도</span>
                  </span>
                )}
                <span aria-hidden="true" className="ml-0.5 text-muted">›</span>
              </button>
            }
          />

          <div className="flex min-h-11 items-center justify-between gap-2">
            <p className="min-w-0">
              🌸 이름 : <span id="name">{userName}</span>
            </p>
            <button id="changeName" type="button" onClick={() => openDialog("login")} className={linkClass}>
              이름 바꾸기<span aria-hidden="true" className="ml-0.5 text-muted">›</span>
            </button>
          </div>

          <div ref={myMessageRef} className="scroll-my-6">
            <div className="flex min-h-11 items-center justify-between gap-2">
              <p className="min-w-0">📖 오늘 내게 주신 말씀</p>
              <button id="openMyWords" type="button" onClick={() => openDialog("myWords")} className={linkClass}>
                모아보기<span aria-hidden="true" className="ml-0.5 text-muted">›</span>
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
        </div>


        <div className="relative mt-4 text-center">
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
        <RecordSheet
          copyResult={copyResult}
          day={day}
          text={recordText}
          briefing={{ year: currentPlan.date.split("-")[0], index: currentPlan.index, myMessage }}
          onCopyResult={setCopyResult}
          onClose={() => setCopyResult(null)}
        />
      </div>
    </div>
  );
};

// 줄 오른쪽 끝의 창 여는 버튼(받은 기도, 이름 바꾸기, 모아보기). 테두리 있는 작은 알약이라 버튼으로 보인다.
// 보이는 크기는 32px, 누르는 영역은 after로 위아래를 늘려 44px
const linkClass =
  "relative inline-flex h-8 shrink-0 items-center rounded-full border border-border bg-surface px-3 text-sm text-foreground hover:border-primary hover:text-primary after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default RecordForm;
