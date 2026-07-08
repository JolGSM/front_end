// "활동별 통계" 화면 — 과목별 실행률/졸음·딴짓 횟수
// ⚠️ 목업 데이터(lib/mock/stats.mock.ts) 사용 중, 기간 토글은 UI만 있고 아직 실제로 데이터를 필터링하지 않음

'use client';
import { useState } from 'react';
import { StatsPeriod } from '@/types/stats';
import { MOCK_ACTIVITY_STATS } from '@/lib/mock/stats.mock';

const PERIODS: StatsPeriod[] = ['주간', '월간', '전체'];

// 과목(nominal categorical) 5개에 고정 순서로 배정하는 색상 — 순서를 절대 순환시키지 않음
const CATEGORY_THEMES = [
  { tick: 'bg-emerald-500', text: 'text-emerald-600', bar: 'bg-emerald-400' },
  { tick: 'bg-blue-500', text: 'text-blue-600', bar: 'bg-blue-400' },
  { tick: 'bg-violet-500', text: 'text-violet-600', bar: 'bg-violet-400' },
  { tick: 'bg-amber-500', text: 'text-amber-600', bar: 'bg-amber-400' },
  { tick: 'bg-pink-500', text: 'text-pink-600', bar: 'bg-pink-400' },
];

export function ActivityStatsView() {
  const [period, setPeriod] = useState<StatsPeriod>('주간');

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <div className="flex gap-1 rounded-full bg-gray-100 p-1 dark:bg-gray-800">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                period === p
                  ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {MOCK_ACTIVITY_STATS.map((stat, i) => {
          const theme = CATEGORY_THEMES[i % CATEGORY_THEMES.length];
          return (
            <div key={stat.id} className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
              <div className="mb-3 flex items-start justify-between">
                <div className="flex gap-3">
                  <span className={`mt-1 h-5 w-1 rounded-full ${theme.tick}`} />
                  <div>
                    <p className="font-semibold dark:text-gray-100">{stat.title}</p>
                    <p className="text-sm text-gray-400">
                      {stat.sessionCount}세션 · 누적 {stat.totalDuration}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-bold ${theme.text}`}>{stat.executionRate}%</p>
                  <p className="text-xs text-gray-400">실행률</p>
                </div>
              </div>

              <div className="mb-2 flex items-center gap-3 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-gray-400" />
                  졸음 {stat.drowsyCount}회
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1 w-1 rounded-full bg-gray-400" />
                  딴짓 {stat.distractedCount}회
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div className={`h-full rounded-full ${theme.bar}`} style={{ width: `${stat.executionRate}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
