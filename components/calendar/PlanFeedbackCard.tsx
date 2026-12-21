// 선택한 날짜 일정에 대한 AI 사전 피드백 카드 — POST /ai/llm/feedback/schedule
// 버튼을 눌렀을 때만 생성 (LLM 호출이라 수십 초 걸릴 수 있음), 날짜가 바뀌면 결과를 비움

'use client';
import { useState } from 'react';
import { aiErrorMessage, requestScheduleFeedback, ScheduleFeedbackContent } from '@/lib/api/feedback';

interface Props {
  date: string; // "YYYY-MM-DD"
  hasPlans: boolean;
}

export function PlanFeedbackCard({ date, hasPlans }: Props) {
  const [result, setResult] = useState<{ date: string; content: ScheduleFeedbackContent } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const content = result?.date === date ? result.content : null;

  const handleRequest = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResult({ date, content: await requestScheduleFeedback(date) });
    } catch (err) {
      setError(aiErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-500/10">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">AI 일정 피드백</p>
        <button
          onClick={handleRequest}
          disabled={isLoading || !hasPlans}
          className="min-h-11 rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          {isLoading ? '분석 중...' : content ? '다시 받기' : '피드백 받기'}
        </button>
      </div>
      {content ? (
        <>
          <p className="mb-2 text-sm text-emerald-800 dark:text-emerald-300">{content.summary}</p>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-emerald-800/80 dark:text-emerald-300/80">
            {content.suggestions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-xs text-emerald-800/70 dark:text-emerald-300/70">
          {hasPlans ? '일정 배치에 대한 AI 조언을 받아보세요' : '일정을 추가하면 AI 조언을 받을 수 있어요'}
        </p>
      )}
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
