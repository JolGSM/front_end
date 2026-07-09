// 프로필(user-service) 도메인 API
// ⚠️ 문서(8절)에 URL만 있고 요청/응답 필드명은 없어서, 프론트 도메인 타입과 최대한 비슷한 snake_case로 추정함.
// 특히 visibility는 프론트가 한글 라벨('전체 공개' 등)을 쓰는데 백엔드는 영문 enum일 가능성이 높아 변환 테이블을 둠.

import { apiClient } from './client';
import { ProfileEditInput, ProfileVisibility } from '@/types/profile';

interface UserProfileResponse {
  id: string;
  nickname: string;
  email: string;
  bio?: string;
  visibility?: string; // "public" | "friends" | "private" 로 추정
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  bio: string;
  visibility: ProfileVisibility;
}

const VISIBILITY_TO_BACKEND: Record<ProfileVisibility, string> = {
  '전체 공개': 'public',
  친구만: 'friends',
  비공개: 'private',
};

const VISIBILITY_FROM_BACKEND: Record<string, ProfileVisibility> = {
  public: '전체 공개',
  friends: '친구만',
  private: '비공개',
};

function toProfile(res: UserProfileResponse): Profile {
  return {
    id: res.id,
    name: res.nickname,
    email: res.email,
    bio: res.bio ?? '',
    visibility: (res.visibility && VISIBILITY_FROM_BACKEND[res.visibility]) || '전체 공개',
  };
}

export async function fetchMyProfile(): Promise<Profile> {
  const res = await apiClient<UserProfileResponse>('/users/me');
  return toProfile(res);
}

export async function updateMyProfile(input: ProfileEditInput): Promise<Profile> {
  const res = await apiClient<UserProfileResponse>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify({
      nickname: input.nickname,
      bio: input.bio,
      visibility: VISIBILITY_TO_BACKEND[input.visibility],
    }),
  });
  return toProfile(res);
}

export interface UserSearchResult {
  id: string;
  nickname: string;
  email: string;
}

export async function searchUsersByNickname(nickname: string): Promise<UserSearchResult[]> {
  if (!nickname.trim()) return [];
  const res = await apiClient<UserSearchResult[]>(`/users/search?nickname=${encodeURIComponent(nickname)}`);
  return res;
}

// GET /streaks 응답 필드명도 문서에 없어 추정 (current_streak)
export async function fetchStreakDays(): Promise<number> {
  const res = await apiClient<{ current_streak: number }>('/streaks');
  return res.current_streak;
}
