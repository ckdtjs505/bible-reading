export type VerseMark = { id: string; label: string; ratio: number };
export type MarkGroup = VerseMark & { end: number };

// 화면 끝 표시가 서로 겹쳐 잘못 눌리지 않게, 앞 절과 minGap 안에 있는 절은 한 표시로 잇는다.
// ratio는 묶음 첫 절, end는 마지막 절의 페이지 안 위치(0~1). 여러 절을 담으면 그만큼 길어진다
export const groupMarks = (marks: VerseMark[], minGap: number): MarkGroup[] =>
  [...marks]
    .sort((a, b) => a.ratio - b.ratio)
    .reduce<MarkGroup[]>((groups, mark) => {
      const last = groups.at(-1);
      return last && mark.ratio - last.end < minGap
        ? [...groups.slice(0, -1), { ...last, end: mark.ratio }]
        : [...groups, { ...mark, end: mark.ratio }];
    }, []);
