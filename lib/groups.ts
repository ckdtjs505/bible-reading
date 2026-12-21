export type RosterRow = { name: string; group: string };

const MAX_NAME = 50;

// 구글 시트에서 '이름, 조' 두 칸을 복사해 붙인 글을 명단으로 바꾼다. 탭이나 쉼표로 나뉜다
// 직접 칠 때는 칸 안에서 탭을 칠 수 없어, 탭과 쉼표가 없으면 띄어쓰기로 나눈다
// 빈 줄과 머리글(이름)은 건너뛰고, 같은 이름이 또 나오면 뒤의 조를 쓴다
export const parseRoster = (text: string): { rows: RosterRow[]; errors: string[] } => {
  const byName = new Map<string, string>();
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [name = "", group = ""] = line
      .trim()
      .split(/[\t,]/.test(line) ? /\t|,/ : /\s+/)
      .map((cell) => cell.trim());
    if (name === "이름") return;
    if (!name || !group || name.length > MAX_NAME || group.length > MAX_NAME) {
      errors.push(`${i + 1}번째 줄: ${line.trim()}`);
      return;
    }
    byName.set(name, group);
  });
  return { rows: [...byName].map(([name, group]) => ({ name, group })), errors };
};

// 조원과 오늘 마지막으로 기록한 시각(없으면 null)
export type GroupMate = { name: string; recordedAt: number | null };

// 오늘 기록한 조원은 최근 순으로 앞에(맨 앞이 단톡방의 바로 앞사람일 가능성이 크다), 나머지는 가나다순
export const orderGroupMates = (
  names: string[],
  todayTimes: { name: string; recordedAt: Date }[],
): GroupMate[] => {
  const latest = new Map<string, number>();
  for (const { name, recordedAt } of todayTimes) {
    latest.set(name, Math.max(latest.get(name) ?? 0, recordedAt.getTime()));
  }
  return names
    .map((name) => ({ name, recordedAt: latest.get(name) ?? null }))
    .sort((a, b) => (b.recordedAt ?? -1) - (a.recordedAt ?? -1) || a.name.localeCompare(b.name, "ko"));
};

// 방금 / 10분 전 / 3시간 전
export const formatAgo = (at: number, now: number) => {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  return `${Math.floor(minutes / 60)}시간 전`;
};

// 명단 이름 중 사이트에서 기록한 적 없는 이름과, 같은 사람일 수 있는 기록 이름(띄어쓰기만 다르거나 한쪽이 다른 쪽을 품음)
// 이름이 다르면 조원 버튼도, 받은 기도도 이어지지 않아 관리자가 미리 맞추게 한다
export const findNameMismatches = (roster: string[], recordNames: string[]) => {
  const recorded = new Set(recordNames);
  const bare = (name: string) => name.replace(/\s+/g, "");
  return roster
    .filter((name) => !recorded.has(name))
    .map((name) => ({
      name,
      similar: recordNames.filter((other) => {
        const [a, b] = [bare(name), bare(other)];
        return a === b || (Math.min(a.length, b.length) >= 2 && (a.includes(b) || b.includes(a)));
      }),
    }));
};
