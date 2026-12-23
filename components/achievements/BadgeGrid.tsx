// 획득한 뱃지 그리드 — earned=false인 뱃지는 흐리게(grayscale) 표시해서 아직 못 딴 걸 나타냄

import { AchievementBadge } from '@/types/achievement';

interface Props {
  badges: AchievementBadge[];
}

export function BadgeGrid({ badges }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {badges.map((badge) => (
        <div
          key={badge.id}
          className={`flex flex-col items-center gap-2 rounded-2xl bg-gray-200 py-6 text-center dark:bg-gray-800/60 ${
            badge.earned ? '' : 'grayscale opacity-40'
          }`}
        >
          <span className="text-3xl">{badge.emoji}</span>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{badge.label}</p>
            <p className="text-xs text-gray-400">{badge.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
