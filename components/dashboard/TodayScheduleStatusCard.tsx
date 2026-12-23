// 오늘 일정 현황 리스트 (완료/진행중/예정 상태 표시)

import { PlanStatus } from '@/types/plan';
import { TodayScheduleItem } from '@/types/dashboard';

interface Props {
  items: TodayScheduleItem[];
}

const statusStyle: Record<PlanStatus, string> = {
  완료: 'text-emerald-500',
  진행중: 'text-blue-500',
  예정: 'text-gray-400',
  종료: 'text-gray-300 dark:text-gray-600',
};

const dotStyle: Record<PlanStatus, string> = {
  완료: 'bg-emerald-400',
  진행중: 'bg-blue-400',
  예정: 'bg-gray-300',
  종료: 'bg-gray-300 dark:bg-gray-700',
};

export function TodayScheduleStatusCard({ items }: Props) {
  return (
    <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
      <h3 className="mb-4 font-bold dark:text-gray-100">오늘 일정 현황</h3>

      {items.length === 0 && <p className="text-sm text-gray-400">오늘 일정이 없습니다</p>}
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
              <span className={`h-1.5 w-1.5 rounded-full ${dotStyle[item.status]}`} />
              {item.title}
            </span>
            <span className={`font-medium ${statusStyle[item.status]}`}>{item.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
