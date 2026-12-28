/*피드백: AI 사전/세션/일일 피드백 히스토리*/
// AI-LLM 히스토리(GET /ai/llm/feedback)에 연동됨
// ?type=schedule|session|daily 로 들어오면 그 필터를 고른 채로 시작 (세션 요약의 "피드백 기록 보기" → ?type=session)

'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { FeedbackCard } from '@/components/feedback/FeedbackCard';
import { Feedback, FeedbackType } from '@/types/feedback';
import { fetchFeedbackHistory } from '@/lib/api/feedback';
import { SkeletonList } from '@/components/common/Skeleton';

const FILTERS: Array<{ label: string; type: FeedbackType | '전체' }> = [
  { label: '전체', type: '전체' },
  { label: '사전 피드백', type: '사전' },
  { label: '세션 피드백', type: '세션' },
  { label: '일일 종합', type: '일일' },
];

const TYPE_PARAM: Record<string, FeedbackType> = { schedule: '사전', session: '세션', daily: '일일' };

function FeedbackContent() {
  const searchParams = useSearchParams();
  const [activeFilter, setActiveFilter] = useState<FeedbackType | '전체'>(
    () => TYPE_PARAM[searchParams.get('type') ?? ''] ?? '전체'
  );
  // 어떤 필터의 결과인지 같이 기억 — 필터를 바꾼 직후엔 이전 결과 대신 자리표시자를 보여줌
  const [result, setResult] = useState<{ filter: FeedbackType | '전체'; feedbacks: Feedback[] } | null>(null);
  const isLoading = result?.filter !== activeFilter;
  const feedbacks = isLoading ? [] : result.feedbacks;

  useEffect(() => {
    fetchFeedbackHistory(activeFilter === '전체' ? undefined : activeFilter)
      .then((res) => setResult({ filter: activeFilter, feedbacks: res.feedbacks }))
      .catch(() => setResult({ filter: activeFilter, feedbacks: [] }));
  }, [activeFilter]);

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold dark:text-gray-100">AI 피드백</h2>
          <p className="mb-4 text-sm text-gray-400">학습 패턴 분석과 개선 제안을 확인하세요</p>

          <div className="mb-6 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                onClick={() => setActiveFilter(f.type)}
                aria-pressed={activeFilter === f.type}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
                  activeFilter === f.type
                    ? 'border border-emerald-400 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-gray-200 text-gray-500 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            {isLoading && <SkeletonList rows={3} rowClassName="h-28 rounded-2xl" />}
            {!isLoading && feedbacks.length === 0 && <p className="text-sm text-gray-400">아직 받은 피드백이 없습니다</p>}
            {feedbacks.map((feedback) => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// 쿼리(?type=)를 읽으므로 Suspense로 감쌈
export default function FeedbackPage() {
  return (
    <Suspense>
      <FeedbackContent />
    </Suspense>
  );
}
