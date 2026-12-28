// "활동별 통계" 화면 — /dashboard/activity-stats(누적 공부 시간/세션 수/평균) + /ai/cv/users/{id}/summary(졸음/딴짓)
// ⚠️ 백엔드 activity-stats는 과목(활동)별로 쪼갠 값을 주지 않아 전체 합계만 보여줌

'use client';
import { useEffect, useState } from 'react';
import { ActivityStats, fetchActivityStats } from '@/lib/api/dashboard';
import { CvSummary, fetchUserCvSummary } from '@/lib/api/cv';
import { fetchMyProfile } from '@/lib/api/users';
import { Skeleton } from '@/components/common/Skeleton';

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h && m) return `${h}시간 ${m}분`;
  if (h) return `${h}시간`;
  // 1분이 안 되는 시간이 "0분"으로 보이지 않게 초까지 보여줌
  if (m) return s ? `${m}분 ${s}초` : `${m}분`;
  return `${s}초`;
}

export function ActivityStatsView() {
  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [cv, setCv] = useState<CvSummary | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    fetchActivityStats()
      .then(setStats)
      .catch(() => setIsError(true));
    fetchMyProfile()
      .then((profile) => fetchUserCvSummary(profile.id))
      .then(setCv)
      .catch(() => {});
  }, []);

  if (isError) return <p className="text-sm text-gray-400">통계를 불러오지 못했습니다</p>;
  if (!stats)
    return (
      <div role="status" aria-label="통계 불러오는 중" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  if (stats.sessionCount === 0) return <p className="text-sm text-gray-400">아직 활동 기록이 없습니다</p>;

  const cards = [
    { label: '누적 공부 시간', value: formatDuration(stats.totalStudySeconds) },
    { label: '완료한 세션', value: `${stats.sessionCount}회` },
    { label: '세션당 평균', value: formatDuration(stats.averageStudySeconds) },
    {
      label: '졸음 감지',
      value: cv ? `${cv.drowsyCount}회` : '-',
      caption: cv ? `총 ${formatDuration(cv.totalDrowsySeconds)}` : undefined,
    },
    {
      label: '딴짓 감지',
      value: cv ? `${cv.distractionCount}회` : '-',
      caption: cv ? `총 ${formatDuration(cv.totalDistractionSeconds)}` : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {cards.map((card) => (
        <div key={card.label} className="min-w-0 rounded-2xl bg-gray-100 p-4 sm:p-5 dark:bg-gray-800/60">
          <p className="mb-2 text-sm text-gray-500">{card.label}</p>
          {/* 세로 모바일 2칸에서 "12시간 33분"이 두 줄로 꺾이지 않게 글자를 조금 줄이고 줄바꿈 금지 */}
          <p className="whitespace-nowrap text-xl font-bold text-emerald-500 sm:text-2xl">{card.value}</p>
          {card.caption && <p className="mt-1 text-xs text-gray-400">{card.caption}</p>}
        </div>
      ))}
    </div>
  );
}
