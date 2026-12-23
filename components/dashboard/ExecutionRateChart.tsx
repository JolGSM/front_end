// 주간 실행률 추이 막대 그래프
// points는 주간 리포트(GET /dashboard/weekly-report)의 요일별 실행률 (dashboard/page.tsx 참고)
// 별도 차트 라이브러리 없이 CSS 막대로 표현

import { WeeklyExecutionPoint } from '@/types/dashboard';

interface Props {
  points: WeeklyExecutionPoint[];
}

export function ExecutionRateChart({ points }: Props) {
  return (
    <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
      <h3 className="mb-4 font-bold dark:text-gray-100">주간 실행률 추이</h3>

      <div className="flex gap-3">
        <div className="flex h-40 flex-col justify-between text-xs text-gray-400">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>

        <div className="flex flex-1 items-end justify-between gap-3 border-l border-gray-300 pl-4 dark:border-gray-700">
          {points.map((point) => (
            <div key={point.day} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-40 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-emerald-400"
                  style={{ height: `${point.rate}%` }}
                />
              </div>
              <span className="text-xs text-gray-400">{point.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
