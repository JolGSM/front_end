// 피드백 카드 한 개 — 유형 뱃지 + 날짜 + 제목 + 본문

import { Feedback, FeedbackType } from '@/types/feedback';

const TYPE_STYLE: Record<FeedbackType, string> = {
  세션: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
  사전: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  일일: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
};

interface Props {
  feedback: Feedback;
}

export function FeedbackCard({ feedback }: Props) {
  return (
    <div className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
      <div className="mb-2 flex items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_STYLE[feedback.type]}`}>
          {feedback.type}
        </span>
        <span className="text-sm text-gray-400">{feedback.date}</span>
      </div>
      <p className="mb-1 font-semibold dark:text-gray-100">{feedback.title}</p>
      <p className="text-sm text-gray-500 dark:text-gray-400">{feedback.message}</p>
    </div>
  );
}
