import GroupMateButtons from "./GroupMateButtons";

type PrayerFieldProps = {
  id: string;
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  value: string;
  onChange: (text: string) => void;
  // 받는 사람 이름 칸. 넘기면 글 칸 위에 보인다
  toName?: { value: string; onChange: (name: string) => void };
  // 줄 이름 옆에 붙는 버튼(받은 기도 등)
  extra?: React.ReactNode;
};

// 골라서 쓰는 기도 한 줄. 복사되는 자리에 그대로 두고, 안 쓰면 흐리게 보인다. 고른 값은 다음 날에도 이어진다
const PrayerField = ({ id, label, isOpen, onToggle, value, onChange, toName, extra }: PrayerFieldProps) => (
  <div>
    <div className="flex flex-wrap items-center gap-x-3">
      {/* 열려 있을 때만 글 칸과 이어진 label이 된다 */}
      {isOpen ? <label htmlFor={id}>{label}</label> : <span className="text-muted">{label}</span>}
      {/* 쓰기/빼기 전환 버튼 */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={`${label} ${isOpen ? "빼기" : "쓰기"}`}
        className={`min-h-11 min-w-11 px-1 text-sm underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
          isOpen ? "text-muted" : "font-semibold text-primary"
        }`}
      >
        {isOpen ? "빼기" : "쓰기"}
      </button>
      {extra}
    </div>
    {/* 받는 사람 고르기(조원 버튼과 이름 칸) */}
    {isOpen && toName && <GroupMateButtons id={`${id}Name`} value={toName.value} onChange={toName.onChange} />}
    {isOpen && (
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="block h-20 w-full rounded-md border border-muted bg-surface p-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      ></textarea>
    )}
  </div>
);

export default PrayerField;
