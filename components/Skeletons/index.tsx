// 불러오는 동안의 자리표시. 다 불러온 화면과 높이를 맞춰 내용이 밀리지 않게 한다.
// 불러오는 중이라는 말은 Header가 하므로 여기는 화면 낭독기에서 숨긴다

// 한 달·한 주 화면은 높이가 같아서(Calendar.css) 한 달 모양 하나로 둘 다 대신한다
export const CalendarSkeleton = () => (
  <div aria-hidden className="border-b border-border px-3 pb-3">
    <div className="calendar-body">
      <div className="flex h-11 items-center justify-center">
        <div className="skeleton h-5 w-28 rounded-full" />
      </div>
      <div className="grid h-6 grid-cols-7 text-center text-sm text-muted">
        {["일", "월", "화", "수", "목", "금", "토"].map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      {/* 날짜 동그라미가 아니라 숫자 크기로 그려 실제 달력만큼 가볍게 보인다 */}
      <div className="grid h-[17.6875rem] grid-cols-7 place-items-center">
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className="skeleton h-4 w-5 rounded-full" />
        ))}
      </div>
    </div>
    <div className="flex h-11 items-center pl-1">
      <div className="skeleton h-4 w-28 rounded-full" />
    </div>
  </div>
);

// 절마다 줄 수와 끝 길이가 다른 글처럼 보이게 한다. 아래로 갈수록 흐려진다
const VERSE_LINES = [
  ["100%", "94%", "58%"],
  ["97%", "36%"],
  ["100%", "92%", "96%", "45%"],
  ["95%", "70%"],
];

// 본문 자리표시. 적어도 화면 높이만큼 자리를 잡는다
export const VersesSkeleton = () => (
  <div aria-hidden className="min-h-screen p-4">
    {/* mask-image: 위는 진하고 아래로 갈수록 투명해진다 */}
    <div className="space-y-9 [mask-image:linear-gradient(black,transparent)]">
      <div className="flex h-11 items-center">
        <div className="skeleton h-5 w-28 rounded-full" />
      </div>
      {VERSE_LINES.map((lines, i) => (
        <div key={i} className="space-y-4">
          {lines.map((width) => (
            <div key={width} className="skeleton h-3.5 rounded-full" style={{ width }} />
          ))}
        </div>
      ))}
    </div>
  </div>
);
