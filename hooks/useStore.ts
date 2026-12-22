//http://zustand.docs.pmnd.rs/integrations/persisting-store-data#usage-in-next.js
// useStore.ts
import { useState, useEffect } from "react";

// 기기에 저장된 스토어 값을 화면이 뜬 뒤에야 돌려준다. 첫 그림에서는 undefined.
// 서버가 그린 화면(저장값 없음)과 브라우저 첫 그림이 달라 생기는 hydration 오류를 막는다
const useStore = <T, F>(
  store: (callback: (state: T) => unknown) => unknown,
  callback: (state: T) => F,
) => {
  const result = store(callback) as F; // 스토어의 지금 값
  const [data, setData] = useState<F>(); // 화면에 줄 값. 처음엔 비어 있다

  // 화면이 뜬 뒤, 그리고 값이 바뀔 때마다 옮겨 담는다
  useEffect(() => {
    setData(result);
  }, [result]);

  return data;
};

export default useStore;
