// 통계 페이지 도메인 타입

export type StatsPeriod = '주간' | '월간' | '전체';

export interface ActivityStat {
  id: string;
  title: string;
  sessionCount: number;
  totalDuration: string; // "23시간 40분"
  drowsyCount: number;
  distractedCount: number;
  executionRate: number; // 0~100
}

export interface TimeBucketFrequency {
  hour: number; // 6, 8, 10 ...
  drowsyCount: number;
  distractedCount: number;
}

export interface WeekdayExecutionRate {
  day: string; // "월" ~ "일"
  rate: number; // 0~100
}

export interface TrendPoint {
  date: string; // "2026-06-08"
  rate: number; // 0~100
}
