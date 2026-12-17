import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 링크 카드를 만드는 로봇(카카오톡, 페이스북 등)에게만 그날 말씀이 든 카드를 준다.
  // 카톡 안 브라우저로 들어온 사람은 "KAKAOTALK"이라 여기에 걸리지 않는다
  rewrites: async () => ({
    beforeFiles: [
      {
        source: "/",
        has: [{ type: "header", key: "user-agent", value: ".*(kakaotalk-scrap|facebookexternalhit).*" }],
        destination: "/share",
      },
    ],
    afterFiles: [],
    fallback: [],
  }),
};

export default nextConfig;
