// Node에는 localStorage가 없어 가짜를 둔다. 스토어가 만들어질 때 읽으므로 스토어보다 먼저 import한다
const saved = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  },
});
