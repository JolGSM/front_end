// 프로필 페이지 도메인 타입

export type ProfileVisibility = '전체 공개' | '친구만' | '비공개';

export interface ProfileEditInput {
  nickname: string;
  bio: string;
  visibility: ProfileVisibility;
}

export interface ProfileStats {
  weeklyExecutionRate: number;
  totalStudyHours: number;
  badgeCount: number;
  friendCount: number;
}

export interface Badge {
  id: string;
  emoji: string;
  label: string;
}

export type FriendStatus = 'online' | 'idle' | 'offline';

export interface Friend {
  id: string;
  nickname: string;
  profileImageUrl?: string | null;
  status: FriendStatus;
  statusMessage?: string;
  currentRoomId?: string | null; // 친구가 들어가 있는 공개 방 (GET /friends의 current_room_id)
}
