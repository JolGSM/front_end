/*성취: 연속 학습 스트릭 + 획득한 뱃지 목록*/
// 백엔드 연동: GET /streaks(현재/최고 기록), /badges(미달성 포함), /dashboard/weekly-report(요일별 학습 여부)
// 뱃지는 이모지로 표시 — 응답에 아이콘이 없어 이름 키워드로 고르고, 미달성 뱃지는 흐리게 보여줌

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { StreakHeroCard } from '@/components/achievements/StreakHeroCard';
import { BadgeGrid } from '@/components/achievements/BadgeGrid';
import { badgeEmoji, fetchBadges, fetchStreak, fetchWeeklyReport, Streak } from '@/lib/api/dashboard';
import { AchievementBadge, WeekdayStreakDay } from '@/types/achievement';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

export default function AchievementsPage() {
  const [streak, setStreak] = useState<Streak>({ currentStreak: 0, longestStreak: 0, lastSessionDate: null });
  const [badges, setBadges] = useState<AchievementBadge[]>([]);
  const [weeklyStreak, setWeeklyStreak] = useState<WeekdayStreakDay[]>(
    WEEKDAYS.map((day) => ({ day, completed: false }))
  );

  useEffect(() => {
    fetchStreak().then(setStreak).catch(() => {});
    fetchBadges()
      .then((list) =>
        setBadges(
          list.map((b) => ({
            id: b.id,
            emoji: badgeEmoji(b.name),
            label: b.name,
            description: b.description,
            earned: b.achieved,
          }))
        )
      )
      .catch(() => {});
    fetchWeeklyReport()
      .then((report) =>
        setWeeklyStreak(
          WEEKDAYS.map((day, i) => ({
            day,
            completed: report.dailySummary.some(
              (d) => (new Date(`${d.date}T00:00:00`).getDay() + 6) % 7 === i && d.studySeconds > 0
            ),
          }))
        )
      )
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">나의 성취</h2>

          <div className="mb-8">
            <StreakHeroCard
              streakDays={streak.currentStreak}
              longestStreak={streak.longestStreak}
              weeklyStreak={weeklyStreak}
            />
          </div>

          <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">뱃지</p>
          {badges.length === 0 ? (
            <p className="text-sm text-gray-400">아직 뱃지 정보가 없습니다</p>
          ) : (
            <BadgeGrid badges={badges} />
          )}
        </div>
      </main>
    </div>
  );
}
