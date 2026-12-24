"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import NameInput from "./NameInput";
import useStore from "@/hooks/useStore";
import { formatAgo } from "@/lib/groups";
import { fetchGroupMates } from "@/lib/browser/api";
import { useUserNameStore } from "@/stores/userNameStore";

type GroupMateButtonsProps = {
  id: string;
  value: string;
  onChange: (name: string) => void;
};

// 받는 사람을 조원 버튼으로 고른다. 오늘 가장 최근에 기록한 조원을 맨 앞에 '추천'으로 보여 준다
// 추천을 미리 골라 두지는 않는다. 틀린 채로 기록하면 엉뚱한 사람에게 알림이 가기 때문이다
const GroupMateButtons = ({ id, value, onChange }: GroupMateButtonsProps) => {
  const me = useStore(useUserNameStore, (state) => state.userName) || "";
  const [isOtherOpen, setIsOtherOpen] = useState(false); // '다른 사람' 검색 칸을 열었는지
  const { data: mates, isError } = useQuery({
    queryKey: ["groupMates", me],
    queryFn: () => fetchGroupMates(me),
    enabled: !!me,
    // 기도 칸을 열 때마다 새로 물어 방금 기록한 사람을 놓치지 않는다
    staleTime: 0,
    refetchOnMount: "always",
  });

  // 이름이 없거나, 조 명단에 내가 없거나, 불러오지 못하면 이름 검색 칸만 보여 기도를 막지 않는다
  if (!me || isError || (mates && mates.length === 0)) return <NameInput id={id} value={value} onChange={onChange} />;
  if (!mates) return <p className="mb-2 min-h-11 py-2 text-sm text-muted">조원을 불러오는 중…</p>;

  const isMate = mates.some(({ name }) => name === value); // 고른 이름이 조원인지
  // 검색 칸을 열었거나, 조원이 아닌 이름이 이미 들어 있으면(전에 쓰던 기도 등) 검색 칸을 보인다
  const showSearch = isOtherOpen || (!!value && !isMate);
  const now = Date.now();

  return (
    <div className="mb-2">
      {/* 고르기 전과 후에 같은 한 줄을 바꿔 써 높이가 바뀌지 않게 한다 */}
      {/* 기도가 받는 사람에게 간다는 핵심 안내라 본문 크기로 또렷하게 쓴다 */}
      <p className="text-base text-foreground [word-break:keep-all]">
        {value ? (
          <>
            💌 <span className="font-semibold text-primary">{value}</span> 님께 이 기도가 전해져요
          </>
        ) : (
          "누구를 위해 기도할까요? 고른 분께 기도 내용이 전해져요"
        )}
      </p>
      {/* 버튼은 기록 카드의 다른 알약 버튼과 같은 크기. 누르는 자리가 위아래로 6px씩 넓어서 줄 간격을 12px 둔다 */}
      <div className="mt-2 flex flex-wrap gap-x-2 gap-y-3">
        {mates.map(({ name, recordedAt }, i) => {
          const isPicked = name === value;
          // 목록이 '오늘 최근 기록 순'이라 첫째가 오늘 기록했으면 추천이다
          const isRecommended = i === 0 && recordedAt !== null;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={isPicked}
              onClick={() => {
                onChange(isPicked ? "" : name); // 고른 사람을 다시 누르면 풀린다
                setIsOtherOpen(false);
              }}
              className={`relative inline-flex h-8 items-center rounded-full border px-3 text-sm after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isPicked
                  ? "border-primary bg-primary font-semibold text-on-primary"
                  : isRecommended
                    ? "border-primary bg-primary-soft text-foreground"
                    : "border-border bg-surface text-foreground"
              }`}
            >
              {name}
              {/* 오늘 기록한 조원은 언제 기록했는지 붙인다 */}
              {recordedAt !== null && (
                <span className={`ml-1 text-xs ${isPicked ? "" : "text-muted"}`}>
                  · {isRecommended ? `추천 · ${formatAgo(recordedAt, now)} 기록` : formatAgo(recordedAt, now)}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={showSearch}
          onClick={() => {
            // 검색으로 고를 때는 조원 선택을 풀어, 고른 이름이 두 곳에 보이지 않게 한다
            if (!isOtherOpen && isMate) onChange("");
            setIsOtherOpen(!isOtherOpen);
          }}
          className={`relative inline-flex h-8 items-center rounded-full border px-3 text-sm after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            showSearch ? "border-primary bg-primary-soft font-semibold text-foreground" : "border-muted bg-surface text-foreground"
          }`}
        >
          🔍 다른 사람
        </button>
      </div>
      {showSearch && (
        <div className="mt-2">
          <NameInput id={id} value={value} onChange={onChange} />
        </div>
      )}
    </div>
  );
};

export default GroupMateButtons;
