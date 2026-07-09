/*대시보드*/
// 대시보드 페이지: 컴포넌트 조립만 담당
// ⚠️ 상단 요약/차트/일정/AI 인사이트는 정적 목업 — GET /dashboard/execution-rate, /dashboard/activity-stats,
// /dashboard/pattern, /dashboard/weekly-report는 URL만 문서에 있고 응답 필드명이 없어서 연동을 보류함.
// "세션 시작" 버튼만 실제로 /session 페이지(세션 시작 API 연동됨)로 이동함

'use client';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { SessionStatsCard } from '@/components/dashboard/SessionStatsCard';
import { ExecutionRateChart } from '@/components/dashboard/ExecutionRateChart';
import { TodayScheduleStatusCard } from '@/components/dashboard/TodayScheduleStatusCard';
import { AiFeedbackCard } from '@/components/dashboard/AiFeedbackCard';

const MOCK_USER_NAME = '민수';
const MOCK_DATE_LABEL = '2026년 7월 7일 화요일';

const MOCK_STATS = {
  todayExecutionRate: 78,
  completedPlanCount: 3,
  totalPlanCount: 5,
  todayStudyTimeLabel: '4:32',
  goalStudyTimeLabel: '목표 6시간 중',
  weeklyExecutionRate: 82,
  weeklyExecutionRateDiffLabel: '↑ 지난주 대비 +5%',
  averageFocusRate: 87,
  focusMeasureLabel: 'CV 기반 측정',
};

const MOCK_WEEKLY_POINTS = [
  { day: '월', rate: 0 },
  { day: '화', rate: 0 },
  { day: '수', rate: 0 },
  { day: '목', rate: 0 },
  { day: '금', rate: 0 },
  { day: '토', rate: 0 },
  { day: '일', rate: 0 },
];

const MOCK_TODAY_SCHEDULE = [
  { id: '1', title: '수학 미적분', status: '완료' as const },
  { id: '2', title: '영어 독해', status: '완료' as const },
  { id: '3', title: '물리 역학', status: '진행중' as const },
  { id: '4', title: '화학 유기', status: '예정' as const },
  { id: '5', title: '국어 문학', status: '예정' as const },
];

const MOCK_AI_INSIGHT =
  '오전 세션 집중률이 92%로 매우 높습니다. 어려운 과목은 오전에 배치하고, 오후에는 복습 위주로 진행하는 것을 추천합니다.';

export default function DashboardPage() {
  const router = useRouter();

  return (
    <div className="flex">
      <Header />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold dark:text-gray-100">안녕하세요, {MOCK_USER_NAME}님</h2>
              <p className="text-sm text-gray-400">{MOCK_DATE_LABEL}</p>
            </div>
            <button
              onClick={() => router.push('/session')}
              className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              세션 시작
            </button>
          </div>

          <div className="flex flex-col gap-6">
            <SessionStatsCard stats={MOCK_STATS} />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
              <ExecutionRateChart points={MOCK_WEEKLY_POINTS} />
              <TodayScheduleStatusCard items={MOCK_TODAY_SCHEDULE} />
            </div>

            <AiFeedbackCard message={MOCK_AI_INSIGHT} />
          </div>
        </div>
      </main>
    </div>
  );
}
