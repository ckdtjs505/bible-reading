"use client";
import Modal from "./Modal";
import useDialogStore from "@/stores/dialogStore";

// 함온성 기본 사용법 안내 창
const HelpDialog: React.FC = () => {
  const { isOpen, dialogType, closeDialog } = useDialogStore(); // 'help' 창일 때만 연다

  return (
    <Modal open={isOpen && dialogType === "help"} title="함온성 사용법" onClose={closeDialog}>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-relaxed [word-break:keep-all]">
        <li>달력에서 날짜를 고르면 그날 말씀이 나와요. 처음에는 오늘 말씀이 열려요.</li>
        <li>말씀을 읽거나 &apos;듣기&apos;를 눌러 들으세요. 글자 크기와 번역본은 &apos;설정&apos;에서 바꿔요.</li>
        <li>마음에 닿은 구절을 누르면 노랗게 담겨요. 다시 누르면 빠져요. 하나 이상 담아야 기록할 수 있어요.</li>
        <li>
          &apos;💝 앞사람을 위한 기도&apos; 옆 스위치를 켜고 기도할 분 이름을 고르세요. 기록하면 그분께
          기도가 전해져요.
        </li>
        <li>
          맨 아래 &apos;기록하고 복사하기&apos;를 누르세요. 이어서 &apos;카톡으로 보내기&apos;를 누르거나 단톡방에
          붙여넣으세요.
        </li>
      </ol>

      <p className="mt-4 text-sm text-muted [word-break:keep-all]">
        밀린 말씀이 있으면 달력 아래에 &apos;이어 읽기&apos;가 나와요.
      </p>
      <p className="mt-2 text-sm text-muted [word-break:keep-all]">
        누가 나를 위해 기도하면 이름 옆에 &apos;💝 받은 기도&apos;가 떠요. 지난 기도는 앞사람을 위한 기도 옆
        &apos;받은 기도&apos;에서 다시 볼 수 있어요.
      </p>

      <button
        type="button"
        onClick={closeDialog}
        className="mt-5 min-h-12 w-full rounded-md bg-primary px-4 text-base font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        확인
      </button>
    </Modal>
  );
};

export default HelpDialog;
