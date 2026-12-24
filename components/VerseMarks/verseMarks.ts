// 표시 하나: 이름표(id), 이름(label, 예: 창세기 1:3), 페이지 위에서 몇 % 지점인지(ratio, 0~1)
export type VerseMark = { id: string; label: string; ratio: number };
// 묶음: 표시에 끝 위치(end)를 더한 것. ratio부터 end까지 이어진 끈 하나다
export type MarkGroup = VerseMark & { end: number };

// 화면 끝 표시가 서로 겹쳐 잘못 눌리지 않게, 앞 절과 minGap 안에 있는 절은 한 표시로 잇는다.
// ratio는 묶음 첫 절, end는 마지막 절의 페이지 안 위치(0~1). 여러 절을 담으면 그만큼 길어진다
export const groupMarks = (marks: VerseMark[], minGap: number): MarkGroup[] =>
  // 받은 목록은 건드리지 않게 복사한 뒤 위에서 아래 순서로 세운다
  [...marks]
    .sort((a, b) => a.ratio - b.ratio)
    .reduce<MarkGroup[]>((groups, mark) => {
      const last = groups.at(-1); // 바로 앞 묶음
      return last && mark.ratio - last.end < minGap
        ? // 앞 묶음 끝과 너무 가까우면 새로 만들지 않고 앞 끈을 여기까지 늘린다
          [...groups.slice(0, -1), { ...last, end: mark.ratio }]
        : // 멀면 시작과 끝이 같은 새 끈을 만든다
          [...groups, { ...mark, end: mark.ratio }];
    }, []);
