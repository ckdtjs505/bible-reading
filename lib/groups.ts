export type RosterRow = { name: string; group: string };

const MAX_NAME = 50;

// 구글 시트에서 '이름, 조' 두 칸을 복사해 붙인 글을 명단으로 바꾼다. 탭이나 쉼표로 나뉜다
// 빈 줄과 머리글(이름)은 건너뛰고, 같은 이름이 또 나오면 뒤의 조를 쓴다
export const parseRoster = (text: string): { rows: RosterRow[]; errors: string[] } => {
  const byName = new Map<string, string>();
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [name = "", group = ""] = line.split(/\t|,/).map((cell) => cell.trim());
    if (name === "이름") return;
    if (!name || !group || name.length > MAX_NAME || group.length > MAX_NAME) {
      errors.push(`${i + 1}번째 줄: ${line.trim()}`);
      return;
    }
    byName.set(name, group);
  });
  return { rows: [...byName].map(([name, group]) => ({ name, group })), errors };
};
