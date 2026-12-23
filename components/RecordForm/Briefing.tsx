import { useQuery } from "@tanstack/react-query";
import { fetchBriefing } from "@/lib/records-api";

export type BriefingInput = { year: string; index: string; myMessage: string };

// 기록 완료 창의 "오늘 함온성 소식". 오늘 몇 명이 함께했는지, 많이 담은 말씀, 내일 분량을 AI가 몇 문장으로 전한다.
// 글이 도착해도 창 높이가 출렁이지 않게 자리를 미리 잡는다(360px 폭에서 7줄쯤, AI에는 120자 안팎으로 쓰게 한다)
const Briefing = ({ year, index, myMessage }: BriefingInput) => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["briefing", year, index, myMessage],
    queryFn: () => fetchBriefing({ year, index, myMessage }),
    // 같은 기록으로 창을 다시 열면 AI를 다시 부르지 않는다
    staleTime: Infinity,
    retry: false,
  });

  return (
    <section aria-labelledby="briefingTitle" className="mt-4 text-left">
      <h3 id="briefingTitle" className="text-sm text-muted">
        오늘 함온성 소식
      </h3>
      {/* ph-no-capture: 담은 말씀이 들어갈 수 있어 통계로 보내지 않는다 */}
      <p
        aria-live="polite"
        className="ph-no-capture mt-1 min-h-[11rem] text-base leading-relaxed [word-break:keep-all]"
      >
        {isPending ? (
          <span className="text-muted">오늘 함온성 소식을 모으는 중…</span>
        ) : isError ? (
          "오늘도 함께해 주셔서 고맙습니다."
        ) : (
          data
        )}
      </p>
    </section>
  );
};

export default Briefing;
