"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { fetchNames } from "@/lib/browser/api";
import { useUserNameStore } from "@/stores/userNameStore";

type NameInputProps = {
  id: string;
  value: string;
  onChange: (name: string) => void;
};

// 받는 사람 이름 칸. 치는 동안 기록한 적 있는 이름을 골라 넣을 수 있게 아래에 띄운다
const NameInput = ({ id, value, onChange }: NameInputProps) => {
  const [isListOpen, setIsListOpen] = useState(false); // 추천 목록을 띄울지
  const me = useStore(useUserNameStore, (state) => state.userName) || ""; // 같은 조를 먼저 보이려고 내 이름을 함께 보낸다
  // 글자마다 묻지 않게 잠깐 멈췄을 때만 찾는다
  const [query, setQuery] = useState(value.trim());
  useEffect(() => {
    const timer = setTimeout(() => setQuery(value.trim()), 300);
    return () => clearTimeout(timer);
  }, [value]);

  const { data: names = [] } = useQuery({
    queryKey: ["names", query, me],
    queryFn: () => fetchNames(query, me),
    enabled: isListOpen && query.length > 0, // 목록이 열려 있고 글자를 쳤을 때만 찾는다
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData, // 새 결과가 올 때까지 앞 결과를 둬 목록이 깜빡이지 않게
  });
  // 지난 검색 결과가 잠깐 남아 있어도 지금 친 글자와 맞는 이름만, 이미 다 쓴 이름은 빼고 보여 준다
  const suggestions = names.filter(({ name }) => name.startsWith(value.trim()) && name !== value.trim());
  const listId = `${id}List`;
  const showList = isListOpen && suggestions.length > 0;

  return (
    <div className="mb-2 flex items-center gap-2">
      <label htmlFor={id} className="shrink-0 text-sm text-muted">
        받는 사람
      </label>
      <div className="relative w-full min-w-0">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsListOpen(true);
          }}
          onFocus={() => setIsListOpen(true)}
          onBlur={() => setIsListOpen(false)}
          maxLength={50}
          autoComplete="off" // 브라우저 자체 자동완성이 우리 목록을 가리지 않게
          // 화면 읽기 프로그램에 '목록이 딸린 입력 칸'임을 알린다
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="이름을 쓰면 그분께 기도가 전해져요"
          className="min-h-11 w-full rounded-md border border-muted bg-surface px-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        />
        {/* 화면 높이가 바뀌지 않게 칸 아래에 겹쳐 띄운다 */}
        {showList && (
          <ul
            id={listId}
            role="listbox"
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-md border border-border bg-surface shadow-lg"
          >
            {suggestions.map(({ name, sameGroup }) => (
              <li key={name} role="option" aria-selected={false}>
                <button
                  type="button"
                  // 누르는 사이 칸에서 포커스가 빠져 목록이 먼저 닫히지 않게 한다
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(name);
                    setIsListOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-base hover:bg-surface-muted focus-visible:bg-surface-muted"
                >
                  {name}
                  {sameGroup && <span className="text-sm text-primary">같은 조</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default NameInput;
