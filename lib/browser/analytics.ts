import posthog from "posthog-js";

// 보낼 수 있는 이벤트와 그 속성. 여기 없는 이름은 보낼 수 없다
type Event =
  | { name: "name_entered" }
  | { name: "record_saved" }
  | { name: "share_clicked"; method: "share" | "copy" }
  | { name: "catch_up_clicked"; from: "calendar" | "after_record" };

// 이름·기도 같은 내용은 절대 속성으로 넣지 않는다. 키가 없거나 차단돼도 앱 동작은 그대로 둔다
export const track = ({ name, ...props }: Event) => {
  try {
    if (posthog.__loaded) posthog.capture(name, props); // PostHog가 뜬 뒤에만 보낸다
  } catch {}
};
