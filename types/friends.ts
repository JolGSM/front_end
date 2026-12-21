// 친구 찾기 페이지 도메인 타입

export interface FriendSearchResult {
  id: string;
  nickname: string;
  profileImageUrl: string | null;
  isFriend: boolean;
}

export interface FriendRequest {
  id: string;
  requesterId: string;
  nickname: string;
  profileImageUrl: string | null;
  requestedAgoLabel: string; // "3시간 전 요청"
}
