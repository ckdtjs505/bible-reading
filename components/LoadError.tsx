// 불러오지 못했을 때의 안내와 다시 시도 버튼
const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  // role="alert": 화면 읽기 프로그램이 뜨자마자 읽어 준다
  <div role="alert" className="px-5 py-16 text-center">
    <p className="text-xl font-bold [word-break:keep-all]">{message}</p>
    <p className="mt-1 text-base text-muted">인터넷 연결을 확인하고 다시 시도해 주세요.</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-5 min-h-11 rounded-md bg-primary px-6 text-base font-bold text-on-primary hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      다시 시도
    </button>
  </div>
);

export default LoadError;
