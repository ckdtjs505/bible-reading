import { useQuery } from "@tanstack/react-query";
import { splitSentences } from "@/lib/briefing";
import { fetchBriefing } from "@/lib/records-api";

export type BriefingInput = { year: string; index: string; myMessage: string };

// 기록 완료 창의 "오늘 함온성 소식". 오늘 몇 명이 함께했는지, 많이 담은 말씀, 내일 분량을 AI가 몇 문장으로 전한다.
// 기다리는 동안 자리를 잡아 두어 글이 와도 창이 크게 튀지 않는다(AI에는 160자 안팎으로 쓰게 한다)
const Briefing = ({ year, index, myMessage }: BriefingInput) => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["briefing", year, index, myMessage],
    queryFn: () => fetchBriefing({ year, index, myMessage }),
    // 같은 기록으로 창을 다시 열면 AI를 다시 부르지 않는다
    staleTime: Infinity,
    retry: false,
  });

  return (
    // 제목 없이 문장만 둔다. 첫 문장("오늘 N명이 함께…")이 무슨 글인지 말해 준다. 화면 낭독기에는 이름을 알려 준다
    <section aria-label="오늘 함온성 소식" className="mt-4 text-left">
      {/* ph-no-capture: 담은 말씀이 들어갈 수 있어 통계로 보내지 않는다. 문장마다 점을 찍어 한 줄씩 */}
      <div aria-live="polite" className="ph-no-capture text-base leading-relaxed [word-break:keep-all]">
        {isPending ? (
          // 기다리는 동안만 보통 글 길이(5줄쯤)만큼 자리를 잡아 둔다. em이라 글자 크기 설정을 따라간다
          <p className="min-h-[8em] text-muted">오늘 함온성 소식을 모으는 중…</p>
        ) : (
          <>
            <ul className="list-disc space-y-1 pl-5 marker:text-primary">
              {(isError ? ["오늘도 함께해 주셔서 고맙습니다."] : splitSentences(data.text)).map((sentence, i) => (
                <li key={i}>{sentence}</li>
              ))}
            </ul>
            {/* 가장 많이 담긴 말씀. AI를 거치지 않은 본문 그대로라 글자가 바뀌지 않는다 */}
            {!isError && data.top && (
              <figure className="mt-3 rounded-xl border border-border bg-surface-muted p-3">
                <figcaption className="text-sm text-muted">
                  오늘 분량에서 가장 많이 담긴 말씀 · {data.top.count}명
                </figcaption>
                <blockquote className="mt-1">
                  <span className="font-bold">{data.top.ref}</span> {data.top.content}
                </blockquote>
              </figure>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default Briefing;
