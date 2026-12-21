/*피드백: AI 사전/세션/일일 피드백 히스토리*/
// AI-LLM 히스토리(GET /ai/llm/feedback)에 연동됨

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { FeedbackCard } from '@/components/feedback/FeedbackCard';
import { Feedback, FeedbackType } from '@/types/feedback';
import { fetchFeedbackHistory } from '@/lib/api/feedback';

const FILTERS: Array<{ label: string; type: FeedbackType | '전체' }> = [
  { label: '전체', type: '전체' },
  { label: '사전 피드백', type: '사전' },
  { label: '세션 피드백', type: '세션' },
  { label: '일일 종합', type: '일일' },
];

export default function FeedbackPage() {
  const [activeFilter, setActiveFilter] = useState<FeedbackType | '전체'>('전체');
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  useEffect(() => {
    fetchFeedbackHistory(activeFilter === '전체' ? undefined : activeFilter)
      .then((res) => setFeedbacks(res.feedbacks))
      .catch(() => setFeedbacks([]));
  }, [activeFilter]);

  return (
    <div className="flex">
      <Header />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold dark:text-gray-100">AI 피드백</h2>
          <p className="mb-4 text-sm text-gray-400">학습 패턴 분석과 개선 제안을 확인하세요</p>

          <div className="mb-6 flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                onClick={() => setActiveFilter(f.type)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  activeFilter === f.type
                    ? 'border border-emerald-400 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            {feedbacks.length === 0 && <p className="text-sm text-gray-400">아직 받은 피드백이 없습니다</p>}
            {feedbacks.map((feedback) => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
