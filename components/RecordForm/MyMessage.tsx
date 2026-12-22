import { useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { verseKey } from "@/lib/footprints";
import { groupByBook } from "@/lib/recordText";
import { fetchSharedVerses } from "@/lib/records-api";
import { usePlans } from "@/stores/plan";
import useVerses from "@/stores/verses";

type Props = {
  verses: Parameters<typeof groupByBook>[0];
  // 구절 없이 기록하려 했으면 안내를 붉게 바꾼다
  isMissing: boolean;
};

// 본문에서 눌러 담은 구절. 아직 없으면 담는 법을 알려준다
const MyMessage = ({ verses, isMissing }: Props) => {
  const { currentPlan } = usePlans();
  const year = currentPlan?.date.split("-")[0] ?? "";
  // 저장된 설정을 읽기 전에는 켜진 것으로 본다
  const showShared = useStore(useVerses, (state) => state.showShared) !== false;
  // 함께 머문 말씀: 그날 분량의 절마다 담은 사람 수(3명 이상만)
  const { data: sharedVerses } = useQuery({
    queryKey: ["sharedVerse", year, currentPlan?.index],
    queryFn: () => fetchSharedVerses(year, currentPlan!.index),
    enabled: showShared && !!currentPlan && currentPlan.index !== "-1",
    staleTime: 5 * 60 * 1000,
  });
  const shared = new Map((showShared ? (sharedVerses ?? []) : []).map((v) => [verseKey(v), v.count]));

  return (
    <div id="myMessage">
      {/* 두 안내를 같은 자리에 겹쳐 두고 하나만 보인다. 줄 수가 달라도 높이가 변하지 않는다 */}
      {verses.length === 0 && (
        <div role="status" className="grid text-sm [word-break:keep-all]">
          <span className={`[grid-area:1/1] text-muted ${isMissing ? "invisible" : ""}`}>
            본문에서 마음에 닿은 구절을 누르면 여기에 담겨요.
          </span>
          <span className={`[grid-area:1/1] font-bold text-danger ${isMissing ? "" : "invisible"}`}>
            아직 기록 전이에요. 본문에서 구절을 먼저 눌러 주세요.
          </span>
        </div>
      )}
      {groupByBook(verses).map(([book, list]) => {
        // 4~6절처럼 이어 담은 절은 마지막 절 아래에 한 번, 그 가운데 가장 큰 사람 수로 보인다
        let runMax = 0;
        return (
          <div key={book} className="mt-3 first:mt-0">
            <div>{book}</div>
            {list.map(({ chapter, verse, content }, i) => {
              runMax = Math.max(runMax, shared.get(verseKey({ book, chapter, verse })) ?? 0);
              const next = list[i + 1];
              const runEnds = !next || next.chapter !== chapter || next.verse !== verse + 1;
              const count = runEnds ? runMax : 0;
              if (runEnds) runMax = 0;
              return (
                <div key={`${chapter}:${verse}`}>
                  {chapter}:{verse} {content}
                  {count > 0 && <p className="text-sm text-muted">👥 오늘 {count}명이 나와 같은 말씀을 담았어요</p>}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

export default MyMessage;
