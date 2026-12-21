// 프로필/사용자 검색 API — back_end/user-service/app/routers/users.py
// ⚠️ 백엔드 프로필엔 email/공개 범위(visibility)가 없음 — email은 빈 문자열, visibility는 기본값으로 채우고 서버에 보내지 않음

import { apiClient, withQuery } from './client';
import { ProfileEditInput, ProfileVisibility } from '@/types/profile';
import { FriendSearchResult } from '@/types/friends';
import { fetchStreak } from './dashboard';

interface UserProfileResponse {
  user_id: number;
  nickname: string;
  profile_image_url: string | null;
  status_message: string | null;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  bio: string;
  profileImageUrl: string | null;
  visibility: ProfileVisibility;
}

export interface OtherUserProfile {
  id: string;
  nickname: string;
  profileImageUrl: string | null;
  statusMessage: string;
  isFriend: boolean;
}

function toProfile(res: UserProfileResponse): Profile {
  return {
    id: String(res.user_id),
    name: res.nickname,
    email: '',
    bio: res.status_message ?? '',
    profileImageUrl: res.profile_image_url,
    visibility: '전체 공개',
  };
}

// 12.1 내 프로필 조회
export async function fetchMyProfile(): Promise<Profile> {
  return toProfile(await apiClient<UserProfileResponse>('/users/me'));
}

// 12.2 내 프로필 수정 (수정할 필드만)
export async function updateMyProfile(input: ProfileEditInput): Promise<Profile> {
  const res = await apiClient<UserProfileResponse>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify({ nickname: input.nickname, status_message: input.bio }),
  });
  return toProfile(res);
}

// 12.3 다른 사용자 프로필 조회
export async function fetchUserProfile(userId: string): Promise<OtherUserProfile> {
  const res = await apiClient<UserProfileResponse & { is_friend: boolean }>(`/users/${userId}`);
  return {
    id: String(res.user_id),
    nickname: res.nickname,
    profileImageUrl: res.profile_image_url,
    statusMessage: res.status_message ?? '',
    isFriend: res.is_friend,
  };
}

// 12.4 사용자 검색 (부분 일치, 최대 20건)
export async function searchUsersByNickname(nickname: string): Promise<FriendSearchResult[]> {
  if (!nickname.trim()) return [];
  const res = await apiClient<
    { user_id: number; nickname: string; profile_image_url: string | null; is_friend: boolean }[]
  >(withQuery('/users/search', { nickname: nickname.trim() }));
  return res.map((u) => ({
    id: String(u.user_id),
    nickname: u.nickname,
    profileImageUrl: u.profile_image_url,
    isFriend: u.is_friend,
  }));
}

// 11.1 스트릭 중 현재 연속일만 필요한 화면용 단축 함수
export async function fetchStreakDays(): Promise<number> {
  return (await fetchStreak()).currentStreak;
}
