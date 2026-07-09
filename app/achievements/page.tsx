/*성취: 연속 학습 스트릭 + 획득한 뱃지 목록*/
// 뱃지는 이모지로 표시 — earned=false인 것들은 아직 못 딴 뱃지라 흐리게 보여줌
// 연속 학습일(streakDays)만 GET /streaks로 실제 연동됨, 나머지(최고 기록/요일별 완료/뱃지 목록)는 정적 목업

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { StreakHeroCard } from '@/components/achievements/StreakHeroCard';
import { BadgeGrid } from '@/components/achievements/BadgeGrid';
import { MOCK_BADGES, MOCK_LONGEST_STREAK, MOCK_WEEKLY_STREAK } from '@/lib/mock/achievements.mock';
import { fetchStreakDays } from '@/lib/api/users';

export default function AchievementsPage() {
  const [streakDays, setStreakDays] = useState(12);

  useEffect(() => {
    fetchStreakDays().then(setStreakDays).catch(() => {});
  }, []);

  return (
    <div className="flex">
      <Header />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">나의 성취</h2>

          <div className="mb-8">
            <StreakHeroCard
              streakDays={streakDays}
              longestStreak={MOCK_LONGEST_STREAK}
              weeklyStreak={MOCK_WEEKLY_STREAK}
            />
          </div>

          <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">획득한 뱃지</p>
          <BadgeGrid badges={MOCK_BADGES} />
        </div>
      </main>
    </div>
  );
}
