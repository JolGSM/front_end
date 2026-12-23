// 대표 뱃지 카드

import { Badge } from '@/types/profile';

interface Props {
  badges: Badge[];
}

export function BadgeShowcase({ badges }: Props) {
  return (
    <div className="mb-4 rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
      <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">대표 뱃지</p>
      {badges.length === 0 && <p className="text-sm text-gray-400">아직 획득한 뱃지가 없습니다</p>}
      <div className="flex gap-6">
        {badges.map((badge) => (
          <div key={badge.id} className="flex flex-col items-center gap-1">
            <span className="text-2xl">{badge.emoji}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{badge.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
