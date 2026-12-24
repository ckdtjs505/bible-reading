import { useQuery } from "@tanstack/react-query";
import useStore from "@/hooks/useStore";
import { findFootprints, verseKey } from "@/lib/footprints";
import { groupByBook } from "@/lib/recordText";
import { fetchMyWords, fetchSharedVerses } from "@/lib/browser/api";
import { usePlanStore } from "@/stores/planStore";
import { useUserNameStore } from "@/stores/userNameStore";
import { useBibleSettingsStore } from "@/stores/bibleSettingsStore";

type Props = {
  verses: Parameters<typeof groupByBook>[0];
  // 구절 없이 기록하려 했으면 안내를 붉게 바꾼다
  isMissing: boolean;
};

// 본문에서 눌러 담은 구절. 아직 없으면 담는 법을 알려준다
const MyMessage = ({ verses, isMissing }: Props) => {
  const { currentPlan } = usePlanStore();
  const year = currentPlan?.date.split("-")[0] ?? ""; // 분량의 해
  // 저장된 설정을 읽기 전에는 켜진 것으로 본다
  const showShared = useStore(useBibleSettingsStore, (state) => state.showShared) !== false;
  // 함께 머문 말씀: 그날 분량의 절마다 담은 사람 수(3명 이상만)
  const { data: sharedVerses } = useQuery({
    queryKey: ["sharedVerse", year, currentPlan?.index],
    queryFn: () => fetchSharedVerses(year, currentPlan!.index),
    enabled: showShared && !!currentPlan && currentPlan.index !== "-1", // 설정에서 껐으면 부르지 않는다
    staleTime: 5 * 60 * 1000,
  });
  // 절 이름표 → 담은 사람 수
  const shared = new Map((showShared ? (sharedVerses ?? []) : []).map((v) => [verseKey(v), v.count]));

  // 지난해 발자국: 작년에도 담았던 구절이면 그때를 알려 준다. 본문(Verses)과 같은 질의를 나눠 쓴다
  const userName = useStore(useUserNameStore, (state) => state.userName) || "";
  const showFootprints = useStore(useBibleSettingsStore, (state) => state.showFootprints) !== false;
  const { data: myWords } = useQuery({
    queryKey: ["myWords", userName],
    queryFn: () => fetchMyWords(userName),
    enabled: !!userName,
  });
  const books = groupByBook(verses); // 담은 구절을 책별로, 성경 순서대로
  // 절 이름표 → 작년에 담았던 때. 설정에서 껐으면 빈 기록으로 찾아 아무것도 안 나온다
  const footprints = findFootprints(
    showFootprints ? (myWords ?? []) : [],
    books.flatMap(([, list]) => list),
    year,
  );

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
      {books.map(([book, list]) => {
        // 4~6절처럼 이어 담은 절은 마지막 절 아래에 한 번, 그 가운데 가장 큰 사람 수로 보인다
        let runMax = 0;
        return (
          <div key={book} className="mt-3 first:mt-0">
            <div>{book}</div>
            {list.map(({ chapter, verse, content }, i) => {
              runMax = Math.max(runMax, shared.get(verseKey({ book, chapter, verse })) ?? 0);
              const next = list[i + 1];
              // 다음 담은 절이 바로 뒤 절이 아니면 이어 담은 묶음이 여기서 끝난다
              const runEnds = !next || next.chapter !== chapter || next.verse !== verse + 1;
              const count = runEnds ? runMax : 0; // 묶음 끝에서만 사람 수를 보인다
              if (runEnds) runMax = 0; // 다음 묶음을 위해 비운다
              const footprint = footprints.get(verseKey({ book, chapter, verse }));
              return (
                <div key={`${chapter}:${verse}`}>
                  {chapter}:{verse} {content}
                  {/* 구절 끝에 짧게. 구절마다 같은 문장이 반복되지 않게 숫자만 다르게 붙인다 */}
                  {count > 0 && <span className={`${PEN} ml-2 whitespace-nowrap`}>{count}명의 마음에도 닿았어요</span>}
                  {footprint?.label && (
                    <p className={PEN}>
                      {footprint.year}년 {footprint.month}월에도 이 말씀에 머무셨네요 👣
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

// 담은 말씀 아래 한 줄: 선생님이 따뜻한 주황 펜으로 옆에 조용히 적어 준 것처럼 손글씨로 쓴다. 말씀보다 앞서지 않게 본문 크기로
const PEN = "font-pen text-xl leading-tight text-amber-600";

export default MyMessage;
