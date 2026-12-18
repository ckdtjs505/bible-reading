// 관리자 화면이 데이터를 읽는 동안 보이는 자리표시. 첫 화면(오늘 카드, 참여 인원, 네 칸) 모양을 따른다
export default function AdminLoading() {
  return (
    <div role="status" className="max-w-5xl animate-pulse">
      <span className="sr-only">불러오는 중</span>
      <div aria-hidden>
        <div className="h-8 w-44 rounded bg-gray-200" />
        <div className="mt-4 rounded-lg border border-gray-200 bg-white p-5">
          <div className="h-6 w-64 rounded bg-gray-200" />
          <div className="mt-3 h-9 w-32 rounded bg-gray-200" />
        </div>
        <div className="mt-6 h-6 w-72 rounded bg-gray-200" />
        <div className="mt-2 h-4 w-48 rounded bg-gray-200" />
        <div className="mt-4 h-3 rounded bg-gray-200" />
        <div className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="bg-white p-4">
              <div className="h-4 w-24 rounded bg-gray-200" />
              <div className="mt-2 h-7 w-14 rounded bg-gray-200" />
              <div className="mt-2 h-4 w-32 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
