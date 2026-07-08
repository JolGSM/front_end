// 친구 찾기 페이지 도메인 타입

export interface FriendSearchResult {
  id: string;
  nickname: string;
  email: string;
}

export interface FriendRequest {
  id: string;
  nickname: string;
  requestedAgoLabel: string; // "3시간 전 요청"
}
