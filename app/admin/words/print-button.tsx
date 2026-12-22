"use client";

// 브라우저 인쇄 창을 연다. 인쇄 창에서 'PDF로 저장'도 고를 수 있다
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-11 rounded bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
    >
      인쇄 / PDF 저장
    </button>
  );
}
