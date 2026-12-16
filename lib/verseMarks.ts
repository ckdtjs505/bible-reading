export type VerseMark = { id: string; label: string; ratio: number };

// 화면 끝 표시가 서로 겹쳐 잘못 눌리지 않게, 묶음 첫 절에서 minGap 안에 있는 절은 한 표시로 묶는다. ratio는 페이지 안 위치(0~1)
export const groupMarks = (marks: VerseMark[], minGap: number): VerseMark[] =>
  [...marks]
    .sort((a, b) => a.ratio - b.ratio)
    .reduce<VerseMark[]>((groups, mark) => {
      const last = groups.at(-1);
      return last && mark.ratio - last.ratio < minGap ? groups : [...groups, mark];
    }, []);
