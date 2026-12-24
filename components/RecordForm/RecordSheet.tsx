import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { CloseButton } from "@/components/dialogs/Modal";
import { track } from "@/lib/browser/analytics";
import { copyText } from "@/lib/browser/copyText";
import Briefing, { type BriefingInput } from "./Briefing";
import NextReading from "./NextReading";

// 기록은 됐고, 카톡 글 복사가 어떻게 됐는지
export type CopyResult = "copied" | "failed" | "blocked";

type Props = {
  // 기록하기 전에는 null이고 창이 닫혀 있다
  copyResult: CopyResult | null;
  day: number;
  // 카톡에 보낼 글
  text: string;
  // "오늘 함온성 소식"을 만들 때 서버에 보낼 분량과 담은 구절
  briefing: BriefingInput;
  onCopyResult: (result: CopyResult) => void;
  onClose: () => void;
};

// 창 안 큰 버튼의 공통 모양과 파란 버튼
const BUTTON =
  "min-h-12 min-w-48 rounded-md px-6 text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
const PRIMARY_BUTTON = `${BUTTON} bg-primary text-on-primary hover:opacity-90 focus-visible:outline-primary`;

// 복사 결과와 공유 기능 유무에 따라 제목 아래 안내 한 줄
const getMessage = (copyResult: CopyResult | null, canShare: boolean) => {
  if (copyResult === "blocked") return "이 기기에서는 복사가 막혀 있어요. 창을 닫고 글을 길게 눌러 복사해 주세요.";
  if (copyResult === "failed") return "글 복사는 안 됐어요. 아래 버튼을 눌러 주세요.";
  if (canShare) return "글도 복사해 두었어요.";
  return "글도 복사해 두었어요. 카톡 단톡방에 붙여넣어 주세요.";
};

// 기록한 뒤 화면 아래에서 올라오는 창. 기록 뒤에 나오는 것은 모두 여기에 두어 메인 화면 높이를 바꾸지 않는다
const RecordSheet = ({ copyResult, day, text, briefing, onCopyResult, onClose }: Props) => {
  // 휴대폰 공유창(Web Share API)을 쓸 수 있는지. 대개 휴대폰에서만 된다
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // 공유창에서 카톡 단톡방을 바로 고르면 붙여넣기를 건너뛸 수 있다. 취소해도 이미 복사돼 있으니 오류는 넘긴다
  const share = async () => {
    track({ name: "share_clicked", method: "share" });
    try {
      await navigator.share({ text });
    } catch {}
  };

  // 처음 복사가 실패했을 때 버튼으로 다시 복사한다. 또 실패하면 길게 눌러 복사하라고 안내한다
  const retryCopy = async () => {
    track({ name: "share_clicked", method: "copy" });
    try {
      await copyText(text);
      onCopyResult("copied");
    } catch {
      onCopyResult("blocked");
    }
  };

  // 큰 버튼 하나: 공유창이 있으면 카톡으로 보내기, 복사가 실패했으면 다시 복사, 아니면 확인
  const renderMainButton = () => {
    if (canShare)
      return (
        <button type="button" onClick={share} className={`${BUTTON} bg-[#FEE500] text-[#191919] focus-visible:outline-foreground`}>
          카톡으로 보내기
        </button>
      );
    if (copyResult === "failed")
      return (
        <button type="button" onClick={retryCopy} className={PRIMARY_BUTTON}>
          다시 복사하기
        </button>
      );
    return (
      <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>
        확인
      </button>
    );
  };

  return (
    // 복사 결과가 생기면(= 기록을 마치면) 열린다
    <Dialog open={copyResult !== null} as="div" onClose={onClose} className="relative z-50 focus:outline-none">
      <div className="fixed inset-0 z-50 w-screen overflow-y-auto bg-black bg-opacity-50">
        {/* items-end: 화면 아래에 붙는다. 아이폰 아래 홈 막대(safe-area)만큼 여백을 둔다 */}
        <div className="flex min-h-full items-end justify-center">
          <DialogPanel className="relative w-full max-w-md rounded-t-2xl bg-surface px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 text-center text-foreground motion-safe:animate-[sheet-up_250ms_ease-out]">
            <CloseButton onClose={onClose} />
            <DialogTitle className="px-10 text-xl font-bold [word-break:keep-all]">✓ {day}일차 기록 완료</DialogTitle>
            <p role="status" className="mt-2 text-base text-muted [word-break:keep-all]">
              {getMessage(copyResult, canShare)}
            </p>
            {copyResult !== null && <Briefing {...briefing} />}
            {/* 복사된 글 그대로. 길면 이 안에서 스크롤한다. ph-no-capture: 기도·말씀 글은 통계로 보내지 않는다 */}
            <p id="recordPreviewLabel" className="mt-4 text-left text-sm text-muted">
              {copyResult === "failed" ? "복사할 글" : "이렇게 복사됐어요"}
            </p>
            <div
              id="recordPreview"
              aria-labelledby="recordPreviewLabel"
              tabIndex={0}
              className="ph-no-capture mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-surface-muted p-3 text-left text-base leading-relaxed [word-break:keep-all] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {text}
            </div>
            <div className="mt-5 flex flex-col items-center gap-2">
              {renderMainButton()}
              <NextReading onClose={onClose} />
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
};

export default RecordSheet;
