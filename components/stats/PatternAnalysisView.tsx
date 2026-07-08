// "패턴 분석" 화면 — 시간대별 졸음/딴짓 히트맵, 요일별 실행률, 월간 실행률 추이
// ⚠️ 목업 데이터(lib/mock/stats.mock.ts) 사용 중

import { MOCK_MONTHLY_TREND, MOCK_TIME_BUCKETS, MOCK_WEEKDAY_RATES } from '@/lib/mock/stats.mock';

// 시퀀셜(단일 색상, 옅음→짙음) 강도 인덱스 계산 — 행마다 자기 자신의 최댓값 기준으로 정규화
function intensityIndex(value: number, max: number, steps: number): number {
  if (max <= 0) return 0;
  return Math.min(steps - 1, Math.round((value / max) * (steps - 1)));
}

const DROWSY_SHADES = ['bg-red-50', 'bg-red-100', 'bg-red-200', 'bg-red-300', 'bg-red-400', 'bg-red-500'];
const DISTRACTED_SHADES = ['bg-amber-50', 'bg-amber-100', 'bg-amber-200', 'bg-amber-300', 'bg-amber-400', 'bg-amber-500'];

function weekdayColor(rate: number): string {
  if (rate >= 85) return 'text-emerald-600';
  if (rate >= 70) return 'text-emerald-500';
  return 'text-gray-400';
}

const CHART_WIDTH = 600;
const CHART_HEIGHT = 120;
const CHART_PADDING = 4;

export function PatternAnalysisView() {
  const maxDrowsy = Math.max(...MOCK_TIME_BUCKETS.map((b) => b.drowsyCount));
  const maxDistracted = Math.max(...MOCK_TIME_BUCKETS.map((b) => b.distractedCount));

  const rates = MOCK_MONTHLY_TREND.map((p) => p.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const points = MOCK_MONTHLY_TREND.map((p, i) => {
    const x = (i / (MOCK_MONTHLY_TREND.length - 1)) * (CHART_WIDTH - CHART_PADDING * 2) + CHART_PADDING;
    const y =
      CHART_HEIGHT -
      CHART_PADDING -
      ((p.rate - min) / (max - min || 1)) * (CHART_HEIGHT - CHART_PADDING * 2);
    return { x, y, rate: p.rate };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x},${CHART_HEIGHT} L${points[0].x},${CHART_HEIGHT} Z`;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
        <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">시간대별 졸음/딴짓 빈도</p>
        <div className="grid grid-cols-[3rem_repeat(12,1fr)] items-center gap-1">
          <span className="text-xs text-gray-400">졸음</span>
          {MOCK_TIME_BUCKETS.map((b) => (
            <div
              key={`drowsy-${b.hour}`}
              title={`${b.hour}시 · 졸음 ${b.drowsyCount}회`}
              className={`h-6 rounded ${DROWSY_SHADES[intensityIndex(b.drowsyCount, maxDrowsy, DROWSY_SHADES.length)]}`}
            />
          ))}

          <span className="text-xs text-gray-400">딴짓</span>
          {MOCK_TIME_BUCKETS.map((b) => (
            <div
              key={`distracted-${b.hour}`}
              title={`${b.hour}시 · 딴짓 ${b.distractedCount}회`}
              className={`h-6 rounded ${DISTRACTED_SHADES[intensityIndex(b.distractedCount, maxDistracted, DISTRACTED_SHADES.length)]}`}
            />
          ))}

          <span />
          {MOCK_TIME_BUCKETS.map((b) => (
            <span key={`label-${b.hour}`} className="text-center text-xs text-gray-400">
              {b.hour}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
        <p className="mb-4 text-sm font-medium text-gray-600 dark:text-gray-300">요일별 실행률 비교</p>
        <div className="flex justify-between">
          {MOCK_WEEKDAY_RATES.map((w) => (
            <div key={w.day} className="text-center">
              <p className={`text-lg font-bold ${weekdayColor(w.rate)}`}>{w.rate}%</p>
              <p className="text-xs text-gray-400">{w.day}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">월간 실행률 추이</p>
        <p className="mb-3 text-xs text-gray-400">최근 30일</p>
        <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="w-full" preserveAspectRatio="none">
          <path d={areaPath} fill="#10b981" fillOpacity={0.1} stroke="none" />
          <path d={linePath} fill="none" stroke="#10b981" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={6} fill="transparent">
              <title>{`${i + 1}일차 · ${p.rate}%`}</title>
            </circle>
          ))}
        </svg>
      </div>
    </div>
  );
}
