// 실행률 + 대시보드/스트릭/뱃지/주간 리포트 API — back_end/execution-service, back_end/dashboard-service/app/routers/*

import { apiClient, withQuery } from './client';

// 6.1 실행률 조회
export interface Execution {
  date: string;
  plannedCount: number;
  completedCount: number;
  executionRate: number; // 0~100
}

export async function fetchExecution(date: string): Promise<Execution> {
  const res = await apiClient<{
    user_id: number;
    date: string;
    planned_count: number;
    completed_count: number;
    execution_rate: number;
  }>(withQuery('/executions', { date }));
  return {
    date: res.date,
    plannedCount: res.planned_count,
    completedCount: res.completed_count,
    executionRate: res.execution_rate,
  };
}

// 7.1 실행률 현황
export async function fetchDashboardExecutionRate(targetDate: string): Promise<number> {
  const res = await apiClient<{ user_id: number; date: string; execution_rate: number }>(
    withQuery('/dashboard/execution-rate', { target_date: targetDate })
  );
  return res.execution_rate;
}

// 7.2 활동별 통계
export interface ActivityStats {
  totalStudySeconds: number;
  sessionCount: number;
  averageStudySeconds: number;
}

export async function fetchActivityStats(): Promise<ActivityStats> {
  const res = await apiClient<{
    user_id: number;
    total_study_seconds: number;
    session_count: number;
    average_study_seconds: number;
  }>('/dashboard/activity-stats');
  return {
    totalStudySeconds: res.total_study_seconds,
    sessionCount: res.session_count,
    averageStudySeconds: res.average_study_seconds,
  };
}

// 7.3 패턴 분석
export async function fetchPatternSummary(): Promise<string> {
  const res = await apiClient<{ user_id: number; pattern_summary: string }>('/dashboard/pattern');
  return res.pattern_summary;
}

// 11.1 스트릭
export interface Streak {
  currentStreak: number;
  longestStreak: number;
  lastSessionDate: string | null;
}

export async function fetchStreak(): Promise<Streak> {
  const res = await apiClient<{
    user_id: number;
    current_streak: number;
    longest_streak: number;
    last_session_date: string | null;
  }>('/streaks');
  return {
    currentStreak: res.current_streak,
    longestStreak: res.longest_streak,
    lastSessionDate: res.last_session_date,
  };
}

// 11.2 뱃지 목록 (미달성 포함)
export interface BadgeInfo {
  id: string;
  name: string;
  description: string;
  achieved: boolean;
  achievedAt: string | null;
}

export async function fetchBadges(): Promise<BadgeInfo[]> {
  const res = await apiClient<
    { badge_id: number; name: string; description: string; achieved: boolean; achieved_at: string | null }[]
  >('/badges');
  return res.map((b) => ({
    id: String(b.badge_id),
    name: b.name,
    description: b.description,
    achieved: b.achieved,
    achievedAt: b.achieved_at,
  }));
}

// 뱃지 응답엔 아이콘이 없어서 이름 키워드로 이모지를 고름
export function badgeEmoji(name: string): string {
  if (/연속|개근|스트릭/.test(name)) return '🔥';
  if (/시간/.test(name)) return '⏱️';
  if (/첫/.test(name)) return '🌱';
  if (/집중/.test(name)) return '🧘';
  if (/스터디|함께/.test(name)) return '👥';
  return '🏅';
}

// 11.3 주간 리포트
export interface WeeklyReport {
  startDate: string;
  endDate: string;
  totalStudySeconds: number;
  sessionCount: number;
  averageExecutionRate: number;
  currentStreak: number;
  drowsyCount: number;
  distractionCount: number;
  dailySummary: { date: string; studySeconds: number; executionRate: number }[];
}

export async function fetchWeeklyReport(startDate?: string): Promise<WeeklyReport> {
  const res = await apiClient<{
    start_date: string;
    end_date: string;
    total_study_seconds: number;
    session_count: number;
    average_execution_rate: number;
    current_streak: number;
    drowsy_count: number;
    distraction_count: number;
    daily_summary: { date: string; study_seconds: number; execution_rate: number }[];
  }>(withQuery('/dashboard/weekly-report', { start_date: startDate }));
  return {
    startDate: res.start_date,
    endDate: res.end_date,
    totalStudySeconds: res.total_study_seconds,
    sessionCount: res.session_count,
    averageExecutionRate: res.average_execution_rate,
    currentStreak: res.current_streak,
    drowsyCount: res.drowsy_count,
    distractionCount: res.distraction_count,
    dailySummary: (res.daily_summary ?? []).map((d) => ({
      date: d.date,
      studySeconds: d.study_seconds,
      executionRate: d.execution_rate,
    })),
  };
}
