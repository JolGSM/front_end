// 성취 페이지 상단: 연속 학습 스트릭 + 이번 주 요일별 완료 현황

import { WeekdayStreakDay } from '@/types/achievement';

interface Props {
  streakDays: number;
  longestStreak: number;
  weeklyStreak: WeekdayStreakDay[];
}

export function StreakHeroCard({ streakDays, longestStreak, weeklyStreak }: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-white p-6 sm:flex-row sm:items-center sm:justify-between dark:from-emerald-500/10 dark:to-gray-900">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-3xl dark:bg-emerald-500/20">
          🔥
        </span>
        <div>
          <p className="text-3xl font-bold text-emerald-500">{streakDays}일</p>
          <p className="text-sm text-gray-400">연속 학습 스트릭 · 최고 기록 {longestStreak}일</p>
        </div>
      </div>

      <div className="flex gap-1.5">
        {weeklyStreak.map((d) => (
          <span
            key={d.day}
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
              d.completed
                ? 'bg-emerald-500 text-white'
                : 'border border-gray-300 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500'
            }`}
          >
            {d.day}
          </span>
        ))}
      </div>
    </div>
  );
}
