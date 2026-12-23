/*프로필: 내 정보, 통계, 뱃지 (친구 목록은 친구 메뉴 /friends에서 확인)*/
// 백엔드 연동: /users/me, /streaks, /friends, /badges, /dashboard/weekly-report, /dashboard/activity-stats
// ⚠️ 백엔드 프로필엔 이메일/공개 범위가 없어 이메일은 비어 있고, 공개 범위 변경은 서버에 저장되지 않음

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ProfileStatsRow } from '@/components/profile/ProfileStatsRow';
import { BadgeShowcase } from '@/components/profile/BadgeShowcase';
import { Badge, Friend, ProfileEditInput } from '@/types/profile';
import { fetchMyProfile, fetchStreakDays, Profile, updateMyProfile } from '@/lib/api/users';
import { fetchFriends } from '@/lib/api/friends';
import { badgeEmoji, fetchActivityStats, fetchBadges, fetchWeeklyReport } from '@/lib/api/dashboard';

const FALLBACK_USER: Profile = {
  id: '',
  name: '',
  email: '',
  bio: '',
  profileImageUrl: null,
  visibility: '전체 공개',
};

export default function ProfilePage() {
  const [user, setUser] = useState<Profile>(FALLBACK_USER);
  const [streakDays, setStreakDays] = useState(0);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<Badge[]>([]);
  const [weeklyExecutionRate, setWeeklyExecutionRate] = useState(0);
  const [totalStudyHours, setTotalStudyHours] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    fetchMyProfile().then(setUser).catch(() => {});
    fetchStreakDays().then(setStreakDays).catch(() => {});
    fetchFriends().then(setFriends).catch(() => {});
    fetchBadges()
      .then((badges) =>
        setEarnedBadges(
          badges.filter((b) => b.achieved).map((b) => ({ id: b.id, emoji: badgeEmoji(b.name), label: b.name }))
        )
      )
      .catch(() => {});
    fetchWeeklyReport()
      .then((report) => setWeeklyExecutionRate(Math.round(report.averageExecutionRate)))
      .catch(() => {});
    fetchActivityStats()
      .then((stats) => setTotalStudyHours(Math.floor(stats.totalStudySeconds / 3600)))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (input: ProfileEditInput) => {
    try {
      const updated = await updateMyProfile(input);
      setUser({ ...updated, visibility: input.visibility });
      setIsEditModalOpen(false);
    } catch {
      alert('프로필을 저장하지 못했습니다');
    }
  };

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <ProfileHeader
            userId={user.id}
            profileImageUrl={user.profileImageUrl}
            name={user.name}
            email={user.email}
            bio={user.bio}
            streakDays={streakDays}
            onEditClick={() => setIsEditModalOpen(true)}
          />

          <ProfileStatsRow
            stats={{
              weeklyExecutionRate,
              totalStudyHours,
              badgeCount: earnedBadges.length,
              friendCount: friends.length,
            }}
          />

          <BadgeShowcase badges={earnedBadges} />
        </div>
      </main>

      {isEditModalOpen && (
        <ProfileEditModal
          userId={user.id}
          serverImageUrl={user.profileImageUrl}
          onPhotoChange={(url) => setUser((prev) => ({ ...prev, profileImageUrl: url }))}
          initialNickname={user.name}
          initialBio={user.bio}
          initialVisibility={user.visibility}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
