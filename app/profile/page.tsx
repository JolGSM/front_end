/*프로필: 내 정보, 통계, 뱃지, 친구 목록*/
// ⚠️ 값은 auth-service/dashboard-service 연동 전까지 쓰는 정적 목업

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ProfileStatsRow } from '@/components/profile/ProfileStatsRow';
import { BadgeShowcase } from '@/components/profile/BadgeShowcase';
import { FriendsList } from '@/components/profile/FriendsList';
import { Badge, Friend, ProfileEditInput, ProfileStats } from '@/types/profile';

// ⚠️ 로그인 연동 전까지 쓰는 가짜 프로필 데이터 — 실제로 만들 때는 이 상수를 지우고
// 로그인한 사용자 정보(auth-service)와 통계(dashboard-service)로 교체
const INITIAL_USER = {
  name: '민수',
  email: 'minsu@email.com',
  bio: '2026 수능 목표 D-150',
  visibility: '전체 공개' as const,
  streakDays: 12,
};

const MOCK_STATS: ProfileStats = {
  weeklyExecutionRate: 82,
  totalStudyHours: 142,
  badgeCount: 5,
  friendCount: 8,
};

const MOCK_BADGES: Badge[] = [
  { id: 'streak-7', emoji: '🔥', label: '7일 연속' },
  { id: 'early-bird', emoji: '🌅', label: '얼리버드' },
  { id: 'perfect-day', emoji: '🎯', label: '완벽한 하루' },
];

// 실제 친구 수(MOCK_STATS.friendCount)는 8명이지만, 카드에는 일부만 보여주고 "전체보기"로 나머지 확인
const MOCK_FRIENDS: Friend[] = [
  { id: '1', nickname: '지원', status: 'online' },
  { id: '2', nickname: '현우', status: 'idle' },
  { id: '3', nickname: '서연', status: 'online' },
  { id: '4', nickname: '하은', status: 'offline' },
  { id: '5', nickname: '준영', status: 'offline' },
  { id: '6', nickname: '유진', status: 'online' },
];

export default function ProfilePage() {
  const [user, setUser] = useState(INITIAL_USER);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const handleSaveProfile = (input: ProfileEditInput) => {
    setUser((prev) => ({ ...prev, name: input.nickname, bio: input.bio, visibility: input.visibility }));
    setIsEditModalOpen(false);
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
            streakDays={user.streakDays}
            onEditClick={() => setIsEditModalOpen(true)}
          />

          <ProfileStatsRow stats={MOCK_STATS} />

          <BadgeShowcase badges={MOCK_BADGES} />

          <FriendsList
            friends={MOCK_FRIENDS}
            totalCount={MOCK_STATS.friendCount}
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
