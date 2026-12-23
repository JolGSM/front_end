/*대시보드*/
// 대시보드 페이지: 컴포넌트 조립만 담당
// 백엔드 연동: /users/me, /calendar/events, /executions(오늘 실행률), /dashboard/weekly-report(주간 실행률/차트/오늘 공부 시간),
// /ai/cv/users/{id}/summary(집중률 계산), /ai/llm/feedback?type=daily(최근 하루 종합 피드백 1건)
// ⚠️ 하루 종합 피드백 생성(POST /ai/llm/feedback/daily)은 LLM을 매번 호출하므로 대시보드 진입 시 자동 호출하지 않음

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { SessionStatsCard } from '@/components/dashboard/SessionStatsCard';
import { ExecutionRateChart } from '@/components/dashboard/ExecutionRateChart';
import { TodayScheduleStatusCard } from '@/components/dashboard/TodayScheduleStatusCard';
import { AiFeedbackCard } from '@/components/dashboard/AiFeedbackCard';
import { fetchMyProfile } from '@/lib/api/users';
import { fetchPlansByDate } from '@/lib/api/plans';
import { Execution, fetchExecution, fetchWeeklyReport, WeeklyReport } from '@/lib/api/dashboard';
import { CvSummary, fetchUserCvSummary } from '@/lib/api/cv';
import { aiErrorMessage, contentToMessage, fetchFeedbackHistory, requestDailyFeedback } from '@/lib/api/feedback';
import { formatDateLabel, getTodayDateString } from '@/lib/utils/date';
import { WeeklyExecutionPoint } from '@/types/dashboard';
import { Plan } from '@/types/plan';
import { useNow } from '@/hooks/useNow';
import { getPlanStatus } from '@/lib/utils/plan-status';
import { Skeleton } from '@/components/common/Skeleton';
import { useIsClient } from '@/hooks/useIsClient';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

function formatHourMinute(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}

// 주간 리포트 daily_summary(월~일) → 차트 점 7개. 날짜가 빠진 요일은 0
function toWeeklyPoints(report: WeeklyReport | null): WeeklyExecutionPoint[] {
  return WEEKDAYS.map((day, i) => {
    const entry = report?.dailySummary.find((d) => (new Date(`${d.date}T00:00:00`).getDay() + 6) % 7 === i);
    return { day, rate: Math.round(entry?.executionRate ?? 0) };
  });
}

// 오늘 날짜·현재 시각으로 그리는 화면이라 브라우저에서만 그림 — 빌드 날짜로 미리 그리면 hydration 오류(#418)
// "2026-12-23" → 그 주 월~일 (집계 기간을 주간 리포트와 맞춘다)
function weekRange(day: string): { startDate: string; endDate: string } {
  const [y, m, d] = day.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const monday = new Date(base.getTime() - ((base.getUTCDay() + 6) % 7) * 86_400_000);
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  return { startDate: monday.toISOString().slice(0, 10), endDate: sunday.toISOString().slice(0, 10) };
}

export default function DashboardPage() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="flex flex-col md:flex-row">
        <Header />
        <main className="min-h-screen flex-1" aria-busy="true" />
      </div>
    );
  }
  return <DashboardContent />;
}

function DashboardContent() {
  const router = useRouter();
  const today = getTodayDateString();
  const [userName, setUserName] = useState('');
  const [todayPlans, setTodayPlans] = useState<Plan[]>([]);
  const now = useNow();
  // 일정 상태(예정→진행중→종료)는 시간이 지날 때마다 다시 계산
  const todaySchedule = todayPlans.map((p) => ({ id: p.id, title: p.title, status: getPlanStatus(p, now) }));
  const [execution, setExecution] = useState<Execution | null>(null);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [cvSummary, setCvSummary] = useState<CvSummary | null>(null);
  const [aiInsight, setAiInsight] = useState('');
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [insightError, setInsightError] = useState<string | null>(null);

  const handleGenerateInsight = async () => {
    setIsGeneratingInsight(true);
    setInsightError(null);
    try {
      const content = await requestDailyFeedback(today);
      setAiInsight(contentToMessage(content as unknown as Record<string, unknown>));
    } catch (err) {
      setInsightError(aiErrorMessage(err));
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  // 처음 불러오는 동안엔 0%·빈 목록 대신 회색 자리표시자
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    void Promise.allSettled([
      fetchMyProfile().then((profile) => {
        setUserName(profile.name);
        return fetchUserCvSummary(profile.id, weekRange(today)).then(setCvSummary);
      }),
      fetchPlansByDate(today).then(setTodayPlans),
      fetchExecution(today).then(setExecution),
      fetchWeeklyReport().then(setWeeklyReport),
    ]).then(() => setIsLoading(false));
    fetchFeedbackHistory('일일', 1, 1)
      .then((res) => setAiInsight(res.feedbacks[0]?.message ?? ''))
      .catch(() => {});
  }, [today]);

  const todayStudySeconds = weeklyReport?.dailySummary.find((d) => d.date === today)?.studySeconds ?? 0;
  const lostSeconds = cvSummary ? cvSummary.totalDrowsySeconds + cvSummary.totalDistractionSeconds : 0;
  // ⚠️ 집중률은 백엔드가 직접 주는 값이 없어 이번 주 공부 시간 대비 이번 주 졸음/딴짓 시간으로 근사 (기간을 맞춰 집계)
  const focusRate =
    weeklyReport && weeklyReport.totalStudySeconds > 0
      ? Math.max(0, Math.round(((weeklyReport.totalStudySeconds - lostSeconds) / weeklyReport.totalStudySeconds) * 100))
      : 0;

  const stats = {
    todayExecutionRate: Math.round(execution?.executionRate ?? 0),
    completedPlanCount: execution?.completedCount ?? 0,
    totalPlanCount: execution?.plannedCount ?? todaySchedule.length,
    todayStudyTimeLabel: formatHourMinute(todayStudySeconds),
    goalStudyTimeLabel: '오늘 누적',
    weeklyExecutionRate: Math.round(weeklyReport?.averageExecutionRate ?? 0),
    weeklyExecutionRateDiffLabel: weeklyReport ? `이번 주 세션 ${weeklyReport.sessionCount}회` : '-',
    averageFocusRate: focusRate,
    focusMeasureLabel: 'CV 기반 측정',
  };

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold dark:text-gray-100">안녕하세요{userName ? `, ${userName}님` : ''}</h2>
              <p className="text-sm text-gray-400">{formatDateLabel(today)}</p>
            </div>
            <button
              onClick={() => router.push('/session')}
              className="min-h-11 shrink-0 rounded-full bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              세션 시작
            </button>
          </div>

          <div className="flex flex-col gap-6">
            {isLoading ? (
              <div role="status" aria-label="대시보드 불러오는 중" className="flex flex-col gap-6">
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-28 rounded-2xl" />
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
                  <Skeleton className="h-64 rounded-2xl" />
                  <Skeleton className="h-64 rounded-2xl" />
                </div>
              </div>
            ) : (
              <>
                <SessionStatsCard stats={stats} />
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
                  <ExecutionRateChart points={toWeeklyPoints(weeklyReport)} />
                  <TodayScheduleStatusCard items={todaySchedule} />
                </div>
              </>
            )}

            <AiFeedbackCard
              message={aiInsight || '아직 AI 인사이트가 없습니다.'}
              onGenerate={handleGenerateInsight}
              isGenerating={isGeneratingInsight}
              error={insightError}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
