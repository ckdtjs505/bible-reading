// 다음 해 함온성 신청 안내. 신청 기간(2026년 12월 27일, 한국 시간)이 지나면 보이지 않는다.
const APPLY_URL = "https://forms.gle/RTy9nhxKaeNXu9bf7";
const APPLY_END = new Date("2026-12-28T00:00:00+09:00");

const ApplyBanner = () => {
  if (new Date() >= APPLY_END) return null;

  return (
    <section className="px-5 pb-4">
      <p className="text-xl font-bold [word-break:keep-all]">2027년 함온성에 함께해요</p>
      <p className="text-base text-gray-600">12월 27일까지 신청을 받아요.</p>
      <a
        href={APPLY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 flex min-h-12 items-center justify-center rounded-md bg-blue-600 px-4 text-lg font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        2027년 함온성 신청하기
      </a>
    </section>
  );
};

export default ApplyBanner;
