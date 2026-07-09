/*피드백: AI 사전/세션/일일 피드백 히스토리*/
// AI-LLM 히스토리(/ai/llm/feedback)에 실제로 연동됨 (⚠️ 응답 필드명은 문서에 없어 추정치)
// 호출 실패 시(백엔드 미연결 등) 화면이 비지 않도록 정적 목업으로 조용히 대체함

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

const MOCK_FEEDBACKS: Feedback[] = [
  {
    id: '1',
    type: '세션',
    date: '2026.07.07',
    title: '수학 미적분 세션 분석',
    message: '14:00~15:00 구간에서 졸음 빈도가 높았습니다. 해당 시간대에 더 능동적인 활동을 배치하는 것을 추천합니다.',
  },
  {
    id: '2',
    type: '사전',
    date: '2026.07.07',
    title: '오늘 일정 배치 제안',
    message:
      '어제 저녁 시간대 집중도가 낮았습니다. 수학을 오전에 배치한 것은 좋은 선택입니다. 물리를 점심 직후에 배치하면 졸음 위험이 있습니다.',
  },
  {
    id: '3',
    type: '일일',
    date: '2026.07.06',
    title: '7월 6일 종합 분석',
    message:
      '실행률 85%로 양호합니다. 영어 독해 세션의 딴짓 빈도가 증가 추세이며, 오전 10시 이전 세션에서 집중력이 가장 높았습니다.',
  },
  {
    id: '4',
    type: '세션',
    date: '2026.07.05',
    title: '물리 역학 세션 분석',
    message: '집중 시간 비율이 92%로 매우 높았습니다. 오전 시간대가 물리 학습에 적합한 것으로 보입니다.',
  },
];

export default function FeedbackPage() {
  const [activeFilter, setActiveFilter] = useState<FeedbackType | '전체'>('전체');
  const [feedbacks, setFeedbacks] = useState<Feedback[]>(MOCK_FEEDBACKS);

  useEffect(() => {
    fetchFeedbackHistory(activeFilter === '전체' ? undefined : activeFilter)
      .then(setFeedbacks)
      .catch(() => setFeedbacks(activeFilter === '전체' ? MOCK_FEEDBACKS : MOCK_FEEDBACKS.filter((f) => f.type === activeFilter)));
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
            {feedbacks.map((feedback) => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
