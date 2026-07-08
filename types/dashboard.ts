// 대시보드 화면에서 쓰는 도메인 타입

import { PlanStatus } from './plan';

// 상단 요약 카드 4개 (오늘 실행률 / 오늘 공부 시간 / 주간 실행률 / 평균 집중률)
export interface SessionSummaryStats {
  todayExecutionRate: number; // 0-100
  completedPlanCount: number;
  totalPlanCount: number;
  todayStudyTimeLabel: string; // "4:32"
  goalStudyTimeLabel: string; // "목표 6시간 중"
  weeklyExecutionRate: number; // 0-100
  weeklyExecutionRateDiffLabel: string; // "↑ 지난주 대비 +5%"
  averageFocusRate: number; // 0-100
  focusMeasureLabel: string; // "CV 기반 측정"
}

// 주간 실행률 추이 차트 한 점
export interface WeeklyExecutionPoint {
  day: string; // "월", "화", ...
  rate: number; // 0-100
}

// 오늘 일정 현황 리스트 항목
export interface TodayScheduleItem {
  id: string;
  title: string;
  status: PlanStatus;
}
