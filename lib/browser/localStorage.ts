// 값을 JSON으로 바꿔 이 기기에 저장한다. 저장했으면 true
export const setLocalStorage = (key: string, value: unknown): boolean => {
  // 서버에서 그릴 때나 저장소를 막은 브라우저에서는 저장하지 않는다
  if (typeof window === "undefined" || !window.localStorage) {
    return false;
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    // 저장 공간이 꽉 찼거나 사생활 보호 모드면 여기로 온다
    console.error("Error setting localStorage:", error);
    return false;
  }
};

// 저장한 값을 읽는다. 없거나 못 읽으면 null
export const getLocalStorage = <T>(key: string): T | null => {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  try {
    const item = localStorage.getItem(key);
    // 글자 "true"/"false"로 저장된 값은 참거짓으로 돌려준다
    if (item === "true" || item === "false") {
      return (item === "true") as T;
    }
    return item ? (JSON.parse(item) as T) : null;
  } catch (error) {
    console.error("Error parsing localStorage item:", error);
    return null;
  }
};
