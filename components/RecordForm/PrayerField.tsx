import GroupMateButtons from "./GroupMateButtons";

type PrayerFieldProps = {
  id: string;
  label: string;
  // 카톡 글에 넣는지. 끄면 칸을 접고 미리보기에서도 빠진다
  isOpen: boolean;
  onToggle: () => void;
  value: string;
  onChange: (text: string) => void;
  // 받는 사람 이름 칸. 넘기면 글 칸 위에 보인다
  toName?: { value: string; onChange: (name: string) => void };
  // 줄 오른쪽 끝에 붙는 버튼(받은 기도 등)
  extra?: React.ReactNode;
};

// 골라서 쓰는 기도 한 줄. 고른 값은 다음 날에도 이어진다
const PrayerField = ({ id, label, isOpen, onToggle, value, onChange, toName, extra }: PrayerFieldProps) => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-1">
        {/* 열려 있을 때만 글 칸과 이어진 label이 된다 */}
        {isOpen ? <label htmlFor={id}>{label}</label> : <span className="text-muted">{label}</span>}
        {/* 넣기 스위치. 켜면 칸이 펼쳐지고 카톡 글에 들어간다 */}
        <button
          type="button"
          role="switch"
          aria-checked={isOpen}
          aria-label={`${label} 카톡 글에 넣기`}
          onClick={onToggle}
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {/* 모양은 같고 바탕색만 바뀐다: 꺼짐 회색, 켜짐 파랑. 흰 동그라미가 오른쪽으로 간다 */}
          <span
            aria-hidden="true"
            className={`relative h-6 w-11 rounded-full transition-colors ${isOpen ? "bg-primary" : "bg-muted"}`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
                isOpen ? "translate-x-5" : ""
              }`}
            />
          </span>
        </button>
      </div>
      {extra}
    </div>
    {/* 받는 사람 고르기(조원 버튼과 이름 칸) */}
    {isOpen && toName && <GroupMateButtons id={`${id}Name`} value={toName.value} onChange={toName.onChange} />}
    {isOpen && (
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="기도를 적어 주세요"
        className="mt-1 block h-20 w-full rounded-md border border-muted bg-surface p-2 text-base placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      ></textarea>
    )}
  </div>
);

export default PrayerField;
