// 불러오는 동안의 자리표시. 다 불러온 화면과 높이를 맞춰 내용이 밀리지 않게 한다.
// 불러오는 중이라는 말은 TodayReading이 하므로 여기는 화면 낭독기에서 숨긴다

// 한 달·한 주 화면은 높이가 같아서(Calendar.css) 한 달 모양 하나로 둘 다 대신한다
export const CalendarSkeleton = () => (
  <div aria-hidden className="border-b border-border px-3 pb-3">
    <div className="calendar-body">
      <div className="flex h-11 items-center justify-center">
        <div className="skeleton h-6 w-32 rounded" />
      </div>
      <div className="mt-6 grid h-[17.6875rem] grid-cols-7 place-items-center">
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className="skeleton h-10 w-10 rounded-full" />
        ))}
      </div>
    </div>
    <div className="flex h-11 items-center justify-between pl-1">
      <div className="skeleton h-5 w-32 rounded" />
      <div className="skeleton h-11 w-[5.75rem] rounded-md" />
    </div>
  </div>
);

export const VersesSkeleton = () => (
  <div aria-hidden className="min-h-screen p-4">
    <div className="flex h-11 items-center justify-between">
      <div className="skeleton h-7 w-28 rounded" />
      <div className="skeleton h-11 w-40 rounded-md" />
    </div>
    {Array.from({ length: 6 }, (_, i) => (
      <div key={i} className="mt-8 space-y-3">
        <div className="skeleton h-6 rounded" />
        <div className="skeleton h-6 w-3/5 rounded" />
      </div>
    ))}
  </div>
);
