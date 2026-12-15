import posthog from "posthog-js";

type Event =
  | { name: "name_entered" }
  | { name: "record_saved" }
  | { name: "share_clicked"; method: "share" | "copy" }
  | { name: "catch_up_clicked"; from: "calendar" | "after_record" };

// 이름·기도 같은 내용은 절대 속성으로 넣지 않는다. 키가 없거나 차단돼도 앱 동작은 그대로 둔다
export const track = ({ name, ...props }: Event) => {
  try {
    if (posthog.__loaded) posthog.capture(name, props);
  } catch {}
};
