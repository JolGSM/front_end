// 상단 요약 카드 4개: 오늘 실행률 / 오늘 공부 시간 / 주간 실행률 / 평균 집중률
// ⚠️ stats는 아직 session-service 연동 전까지 쓰는 정적 목업 (dashboard/page.tsx 참고)

interface Props {
  stats: {
    todayExecutionRate: number;
    completedPlanCount: number;
    totalPlanCount: number;
    todayStudyTimeLabel: string;
    goalStudyTimeLabel: string;
    weeklyExecutionRate: number;
    weeklyExecutionRateDiffLabel: string;
    averageFocusRate: number;
    focusMeasureLabel: string;
  };
}

export function SessionStatsCard({ stats }: Props) {
  const cards = [
    {
      label: '오늘 실행률',
      value: `${stats.todayExecutionRate}%`,
      caption: `${stats.totalPlanCount}개 중 ${stats.completedPlanCount}개 완료`,
    },
    {
      label: '오늘 공부 시간',
      value: stats.todayStudyTimeLabel,
      caption: stats.goalStudyTimeLabel,
    },
    {
      label: '주간 실행률',
      value: `${stats.weeklyExecutionRate}%`,
      caption: stats.weeklyExecutionRateDiffLabel,
    },
    {
      label: '평균 집중률',
      value: `${stats.averageFocusRate}%`,
      caption: stats.focusMeasureLabel,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
          <p className="mb-2 text-sm text-gray-500">{card.label}</p>
          <p className="mb-1 text-2xl font-bold text-emerald-500">{card.value}</p>
          <p className="text-xs text-gray-400">{card.caption}</p>
        </div>
      ))}
    </div>
  );
}
