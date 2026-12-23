// "패턴 분석" 화면 — /dashboard/pattern 패턴 요약 문장, /dashboard/weekly-report(이번 주 요일별 실행률, 최근 4주 실행률 추이)
// ⚠️ 시간대별 졸음/딴짓 빈도는 백엔드에 주는 API가 없어 표시하지 않음

'use client';
import { useEffect, useState } from 'react';
import { fetchPatternSummary, fetchWeeklyReport, WeeklyReport } from '@/lib/api/dashboard';
import { toDateString } from '@/lib/utils/date';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const TREND_WEEKS = 4;

function weekdayColor(rate: number): string {
  if (rate >= 85) return 'text-emerald-600';
  if (rate >= 70) return 'text-emerald-500';
  return 'text-gray-400';
}

// 이번 주 월요일에서 n주 전 월요일 "YYYY-MM-DD"
function mondayWeeksAgo(weeksAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - weeksAgo * 7);
  return toDateString(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

const CHART_WIDTH = 600;
const CHART_HEIGHT = 120;
const CHART_PADDING = 4;

export function PatternAnalysisView() {
  const [patternSummary, setPatternSummary] = useState('');
  const [reports, setReports] = useState<WeeklyReport[]>([]);

  useEffect(() => {
    fetchPatternSummary().then(setPatternSummary).catch(() => {});
    Promise.allSettled(Array.from({ length: TREND_WEEKS }, (_, i) => fetchWeeklyReport(mondayWeeksAgo(i)))).then(
      (results) =>
        setReports(
          results
            .filter((r): r is PromiseFulfilledResult<WeeklyReport> => r.status === 'fulfilled')
            .map((r) => r.value)
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
        )
    );
  }, []);

  const thisWeek = reports.find((r) => r.startDate === mondayWeeksAgo(0));
  const weekdayRates = WEEKDAYS.map((day, i) => {
    const entry = thisWeek?.dailySummary.find((d) => (new Date(`${d.date}T00:00:00`).getDay() + 6) % 7 === i);
    return { day, rate: Math.round(entry?.executionRate ?? 0) };
  });

  const trend = reports.flatMap((r) => r.dailySummary).map((d) => ({ date: d.date, rate: d.executionRate }));
  const rates = trend.map((p) => p.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const points = trend.map((p, i) => {
    const x = (i / Math.max(1, trend.length - 1)) * (CHART_WIDTH - CHART_PADDING * 2) + CHART_PADDING;
    const y =
      CHART_HEIGHT - CHART_PADDING - ((p.rate - min) / (max - min || 1)) * (CHART_HEIGHT - CHART_PADDING * 2);
    return { x, y, rate: p.rate, date: p.date };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L${points[points.length - 1].x},${CHART_HEIGHT} L${points[0].x},${CHART_HEIGHT} Z`
      : '';

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
        <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">학습 패턴 요약</p>
        <p className="text-sm text-gray-700 dark:text-gray-200">{patternSummary || '아직 분석할 기록이 없습니다'}</p>
      </div>

      <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
        <p className="mb-4 text-sm font-medium text-gray-600 dark:text-gray-300">이번 주 요일별 실행률</p>
        <div className="flex justify-between">
          {weekdayRates.map((w) => (
            <div key={w.day} className="text-center">
              <p className={`text-lg font-bold ${weekdayColor(w.rate)}`}>{w.rate}%</p>
              <p className="text-xs text-gray-400">{w.day}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">실행률 추이</p>
        <p className="mb-3 text-xs text-gray-400">최근 {TREND_WEEKS}주</p>
        {points.length < 2 ? (
          <p className="text-sm text-gray-400">아직 기록이 없습니다</p>
        ) : (
          <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="w-full" preserveAspectRatio="none">
            <path d={areaPath} fill="#10b981" fillOpacity={0.1} stroke="none" />
            <path d={linePath} fill="none" stroke="#10b981" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p) => (
              <circle key={p.date} cx={p.x} cy={p.y} r={6} fill="transparent">
                <title>{`${p.date} · ${p.rate}%`}</title>
              </circle>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}
