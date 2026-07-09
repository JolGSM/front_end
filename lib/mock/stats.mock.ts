// 통계 페이지용 임의 목업 데이터
// ⚠️ GET /dashboard/activity-stats, /dashboard/pattern, /executions는 URL/쿼리파라미터만 문서에 있고
// 응답 필드명이 없어서 연동을 보류함 — 백엔드가 응답 스키마를 확정해주면 lib/api/*.ts로 옮기면 됨

import { ActivityStat, TimeBucketFrequency, TrendPoint, WeekdayExecutionRate } from '@/types/stats';

export const MOCK_ACTIVITY_STATS: ActivityStat[] = [
  { id: '1', title: '수학 미적분', sessionCount: 18, totalDuration: '23시간 40분', drowsyCount: 12, distractedCount: 24, executionRate: 87 },
  { id: '2', title: '영어 독해', sessionCount: 15, totalDuration: '19시간 10분', drowsyCount: 8, distractedCount: 31, executionRate: 72 },
  { id: '3', title: '물리 역학', sessionCount: 12, totalDuration: '15시간 20분', drowsyCount: 15, distractedCount: 18, executionRate: 81 },
  { id: '4', title: '화학 유기', sessionCount: 10, totalDuration: '12시간 50분', drowsyCount: 6, distractedCount: 14, executionRate: 78 },
  { id: '5', title: '국어 문학', sessionCount: 7, totalDuration: '8시간 30분', drowsyCount: 4, distractedCount: 9, executionRate: 84 },
];

const HOURS = [6, 8, 10, 12, 14, 16, 18, 20, 22, 0, 2, 4];
const MOCK_DROWSY_BY_HOUR = [2, 3, 1, 5, 9, 8, 5, 3, 2, 4, 5, 4];
const MOCK_DISTRACTED_BY_HOUR = [1, 3, 1, 6, 4, 3, 6, 5, 3, 2, 4, 3];

export const MOCK_TIME_BUCKETS: TimeBucketFrequency[] = HOURS.map((hour, i) => ({
  hour,
  drowsyCount: MOCK_DROWSY_BY_HOUR[i],
  distractedCount: MOCK_DISTRACTED_BY_HOUR[i],
}));

export const MOCK_WEEKDAY_RATES: WeekdayExecutionRate[] = [
  { day: '월', rate: 85 },
  { day: '화', rate: 92 },
  { day: '수', rate: 78 },
  { day: '목', rate: 88 },
  { day: '금', rate: 72 },
  { day: '토', rate: 65 },
  { day: '일', rate: 58 },
];

// 최근 30일, 완만한 상승 추세
export const MOCK_MONTHLY_TREND: TrendPoint[] = Array.from({ length: 30 }, (_, i) => {
  const base = 60 + (28 / 29) * i;
  const noise = [0, 4, -2, 3, -3, 5, -1, 2, -4, 3][i % 10];
  return {
    date: `day-${i + 1}`,
    rate: Math.max(0, Math.min(100, Math.round(base + noise))),
  };
});
