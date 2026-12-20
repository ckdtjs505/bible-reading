"use client";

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
