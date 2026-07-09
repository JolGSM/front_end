/*프로필: 내 정보, 통계, 뱃지, 친구 목록*/
// 내 프로필(/users/me)·연속 학습일(/streaks)·친구 목록(/friends)은 실제로 연동됨
// ⚠️ 통계(주간 실행률/누적 시간 등)와 뱃지는 dashboard-service 응답 스키마가 문서에 없어 계속 정적 목업

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ProfileStatsRow } from '@/components/profile/ProfileStatsRow';
import { BadgeShowcase } from '@/components/profile/BadgeShowcase';
import { FriendsList } from '@/components/profile/FriendsList';
import { Friend, ProfileEditInput, ProfileStats } from '@/types/profile';
import { fetchMyProfile, fetchStreakDays, Profile, updateMyProfile } from '@/lib/api/users';
import { fetchFriends } from '@/lib/api/friends';
import { MOCK_BADGES as MOCK_ACHIEVEMENT_BADGES } from '@/lib/mock/achievements.mock';

// ⚠️ 로그인 연동 전까지 화면이 비어 보이지 않도록 쓰는 초기값 — /users/me 응답이 오면 바로 교체됨
const FALLBACK_USER: Profile = {
  id: '',
  name: '',
  email: '',
  bio: '',
  visibility: '전체 공개',
};

// 성취 페이지에서 달성한(earned) 뱃지가 여기 "대표 뱃지"에도 그대로 들어옴 — 데이터 출처를 achievements.mock.ts로 통일
const EARNED_BADGES = MOCK_ACHIEVEMENT_BADGES.filter((b) => b.earned);

// ⚠️ dashboard-service 응답 스키마 미확정 — 실제 값으로 교체 예정
const MOCK_STATS: ProfileStats = {
  weeklyExecutionRate: 82,
  totalStudyHours: 142,
  badgeCount: EARNED_BADGES.length,
  friendCount: 8,
};

export default function ProfilePage() {
  const [user, setUser] = useState<Profile>(FALLBACK_USER);
  const [streakDays, setStreakDays] = useState(0);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    fetchMyProfile().then(setUser).catch(() => {});
    fetchStreakDays().then(setStreakDays).catch(() => {});
    fetchFriends().then(setFriends).catch(() => {});
  }, []);

  const handleSaveProfile = async (input: ProfileEditInput) => {
    setIsEditModalOpen(false);
    try {
      const updated = await updateMyProfile(input);
      setUser(updated);
    } catch {
      setUser((prev) => ({ ...prev, name: input.nickname, bio: input.bio, visibility: input.visibility }));
    }
  };

  return (
    <div className="flex">
      <Header />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-4xl">
          <ProfileHeader
            name={user.name}
            email={user.email}
            bio={user.bio}
            streakDays={streakDays}
            onEditClick={() => setIsEditModalOpen(true)}
          />

          <ProfileStatsRow stats={{ ...MOCK_STATS, friendCount: friends.length }} />

          <BadgeShowcase badges={EARNED_BADGES} />

          <FriendsList
            friends={friends.slice(0, 6)}
            totalCount={friends.length}
            onViewAll={() => console.log('친구 전체보기')}
          />
        </div>
      </main>

      {isEditModalOpen && (
        <ProfileEditModal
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
