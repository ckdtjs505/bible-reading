// 다음 해 함온성 신청 안내. 맨 위 오늘 말씀 자리가 비는 날(읽을 말씀이 없는 날)에 대신 들어간다.
// 신청 기간(2026년 12월 27일, 한국 시간)이 지나면 원래 빈 날 안내로 돌아간다.
const APPLY_URL = "https://forms.gle/RTy9nhxKaeNXu9bf7";
export const APPLY_END = new Date("2026-12-28T00:00:00+09:00");

// 말씀이 있는 날과 높이(40px + 24px)가 같다
const ApplyBanner = () => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xl font-bold leading-10 [word-break:keep-all]">2027년 함온성 신청</p>
      <p className="text-base text-gray-600">12월 27일까지 받아요.</p>
    </div>
    <a
      href={APPLY_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 shrink-0 items-center rounded-md bg-blue-600 px-4 text-base font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      신청하기
    </a>
  </div>
);

export default ApplyBanner;
