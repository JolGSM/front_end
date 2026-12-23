// 우측 "오늘의 일정" 패널
// 아래쪽 여백(pb-24)은 오른쪽 아래 고정된 챗봇 버튼(ChatbotWidget)에 "일정 추가" 버튼이 가리지 않게 하려는 것
// 이 패널만 오늘(선택한 날짜) 일정을 fetch함 — 달력 격자와는 로딩/에러 상태가 분리되어 있음

import { Plan, Priority, PlanStatus } from '@/types/plan';
import { SkeletonList } from '@/components/common/Skeleton';
import { Empty } from '@/components/common/Empty';
import { useNow } from '@/hooks/useNow';
import { getPlanStatus } from '@/lib/utils/plan-status';
import { ReactNode } from 'react';

interface Props {
  dateLabel: string;
  isToday?: boolean; // 오늘이 아닌 날을 고르면 제목을 "선택한 날의 일정"으로
  plans: Plan[];
  isLoading: boolean;
  isError: boolean;
  onAddClick: () => void;
  onEditClick: (plan: Plan) => void;
  onDeleteClick: (plan: Plan) => void;
  onToggleComplete: (plan: Plan) => void;
  footer?: ReactNode; // 일정 목록 아래, 추가 버튼 위에 넣을 내용 (AI 일정 피드백 카드)
}

const priorityStyle: Record<Priority, string> = {
  높음: 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400',
  보통: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  낮음: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
};

const statusStyle: Record<PlanStatus, string> = {
  완료: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  진행중: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  예정: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
  종료: 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500',
};

export function TodaySchedulePanel({
  dateLabel,
  isToday = true,
  plans,
  isLoading,
  isError,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onToggleComplete,
  footer,
}: Props) {
  const now = useNow();

  return (
    <aside className="flex w-full flex-col border-t border-gray-100 bg-[#FCFCFC] p-4 pb-24 sm:p-6 sm:pb-24 lg:sticky lg:top-0 lg:h-screen lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-4">
        <h3 className="text-lg font-bold dark:text-gray-100">{isToday ? '오늘의 일정' : '선택한 날의 일정'}</h3>
        <p className="text-sm text-gray-400">{dateLabel}</p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-1 lg:overflow-y-auto">
        {isLoading ? (
          <SkeletonList rows={3} rowClassName="h-24 rounded-xl" />
        ) : isError ? (
          <Empty message="일정을 불러오지 못했습니다." />
        ) : plans.length === 0 ? (
          <Empty message="등록된 일정이 없습니다." />
        ) : (
          plans.map((plan) => {
            const status: PlanStatus = plan.completed ? '완료' : getPlanStatus(plan, now);
            return (
            <div key={plan.id} className="border border-gray-100 rounded-xl p-4 dark:border-gray-800">
              <div className="flex justify-between items-start mb-1">
                <span className="text-sm text-gray-400">
                  {plan.startTime} - {plan.endTime}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${statusStyle[status]}`}>
                  {status}
                </span>
              </div>
              <p className="font-semibold mb-1 break-words [overflow-wrap:anywhere] dark:text-gray-100">{plan.title}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <span>목표 {plan.targetDuration}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${priorityStyle[plan.priority]}`}>
                    {plan.priority}
                  </span>
                </div>
                <div className="flex gap-2 text-xs text-gray-400">
                  <button
                    onClick={() => onToggleComplete(plan)}
                    aria-label={`${plan.title} ${plan.completed ? '완료 취소' : '완료'}`}
                    className="min-h-11 px-2 hover:text-emerald-600"
                  >
                    {plan.completed ? '완료 취소' : '완료'}
                  </button>
                  <button onClick={() => onEditClick(plan)} aria-label={`${plan.title} 수정`} className="min-h-11 px-2 hover:text-emerald-600">
                    수정
                  </button>
                  <button onClick={() => onDeleteClick(plan)} aria-label={`${plan.title} 삭제`} className="min-h-11 px-2 hover:text-red-500">
                    삭제
                  </button>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      {footer}

      <button
        onClick={onAddClick}
        className="mt-4 w-full py-3 rounded-xl bg-emerald-500 text-white font-medium hover:bg-emerald-600"
      >
        + 일정 추가
      </button>
    </aside>
  );
}
