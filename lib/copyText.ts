// 카카오톡 인앱 브라우저 등 Clipboard API가 막힌 곳을 위해 execCommand로 한 번 더 시도한다
export const copyText = async (text: string) => {
  try {
    // 권한 창 등으로 writeText가 끝나지 않으면 "기록하는 중"에 갇히므로 2초에서 끊는다
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) => setTimeout(() => reject(new Error("copy timeout")), 2000)),
    ]);
    return;
  } catch {
    // 옛 방식: 안 보이는 글상자에 글을 넣고 골라서 복사한다
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", ""); // 휴대폰에서 자판이 뜨지 않게
    el.style.position = "fixed"; // 붙여도 화면이 스크롤되지 않게
    el.style.opacity = "0";
    // 창이 떠 있으면 바깥 칸은 선택이 막히므로 창 안에 넣는다
    (document.querySelector('[role="dialog"]') ?? document.body).appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    if (!ok) throw new Error("copy failed"); // 둘 다 안 되면 부른 쪽이 알 수 있게 오류를 던진다
  }
};
