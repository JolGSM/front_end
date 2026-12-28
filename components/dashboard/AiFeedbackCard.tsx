// AI 일일 인사이트 카드 — "오늘 종합 피드백 받기"를 누르면 POST /ai/llm/feedback/daily 로 새로 생성
// (생성은 LLM을 호출해서 수십 초 걸릴 수 있어 화면 진입 시 자동으로 부르지 않음)

interface Props {
  message: string;
  onGenerate?: () => void;
  isGenerating?: boolean;
  error?: string | null;
}

export function AiFeedbackCard({ message, onGenerate, isGenerating = false, error }: Props) {
  return (
    <div className="rounded-2xl bg-emerald-50 p-5 dark:bg-emerald-500/10">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <h3 className="whitespace-nowrap font-bold text-emerald-700 dark:text-emerald-400">AI 일일 인사이트</h3>
        </div>
        {onGenerate && (
          <button
            onClick={onGenerate}
            disabled={isGenerating}
            className="min-h-11 whitespace-nowrap rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-60"
          >
            {isGenerating ? 'AI가 분석 중...' : '오늘 종합 피드백 받기'}
          </button>
        )}
      </div>
      <p className="whitespace-pre-line text-sm text-emerald-800 dark:text-emerald-300">{message}</p>
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
