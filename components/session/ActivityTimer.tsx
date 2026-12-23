// 화면 중앙: 실제 공부 시간 타이머 + 정지/재개 버튼 + 졸음/딴짓/정지 통계

import { SessionStats } from '@/types/session';

interface Props {
  formattedTime: string;
  isPaused: boolean;
  onTogglePause: () => void;
  stats: SessionStats;
}

export function ActivityTimer({ formattedTime, isPaused, onTogglePause, stats }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <div className="text-center">
        <p className="text-7xl font-bold tabular-nums tracking-tight text-gray-900 dark:text-gray-100">{formattedTime}</p>
        <p className="mt-2 text-sm text-gray-400">실제 공부 시간</p>
      </div>

      <button
        onClick={onTogglePause}
        aria-label={isPaused ? '재개' : '정지'}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200 text-gray-500 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
      >
        {isPaused ? '▶' : '❚❚'}
      </button>

      <div className="flex items-center gap-8">
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{stats.drowsyCount}</p>
          <p className="text-xs text-gray-400">졸음</p>
        </div>
        <div className="h-8 w-px bg-gray-300 dark:bg-gray-700" />
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{stats.distractedCount}</p>
          <p className="text-xs text-gray-400">딴짓</p>
        </div>
        <div className="h-8 w-px bg-gray-300 dark:bg-gray-700" />
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{stats.awayCount}</p>
          <p className="text-xs text-gray-400">정지</p>
        </div>
      </div>
    </div>
  );
}
