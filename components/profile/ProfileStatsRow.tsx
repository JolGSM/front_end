// 상단 요약 카드 4개: 주간 실행률 / 누적 학습 / 뱃지 / 친구

import { ProfileStats } from '@/types/profile';

interface Props {
  stats: ProfileStats;
}

export function ProfileStatsRow({ stats }: Props) {
  const cards = [
    { label: '주간 실행률', value: `${stats.weeklyExecutionRate}%`, accent: true },
    { label: '누적 학습', value: `${stats.totalStudyHours}h`, accent: false },
    { label: '뱃지', value: `${stats.badgeCount}개`, accent: false },
    { label: '친구', value: `${stats.friendCount}명`, accent: false },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
          <p className="mb-2 text-sm text-gray-500">{card.label}</p>
          <p
            className={`text-2xl font-bold ${
              card.accent ? 'text-emerald-500' : 'text-gray-900 dark:text-gray-100'
            }`}
          >
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
