import { groupByBook } from "@/lib/recordText";

type Props = {
  verses: Parameters<typeof groupByBook>[0];
  // 구절 없이 기록하려 했으면 안내를 붉게 바꾼다
  isMissing: boolean;
};

// 본문에서 눌러 담은 구절. 아직 없으면 담는 법을 알려준다
const MyMessage = ({ verses, isMissing }: Props) => (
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
    {groupByBook(verses).map(([book, list]) => (
      <div key={book} className="mt-3 first:mt-0">
        <div>{book}</div>
        {list.map(({ chapter, verse, content }) => (
          <div key={`${chapter}:${verse}`}>
            {chapter}:{verse} {content}
          </div>
        ))}
      </div>
    ))}
  </div>
);

export default MyMessage;
