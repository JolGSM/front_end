// 친구 API — back_end/user-service/app/routers/friends.py
// ⚠️ 백엔드가 current_room_id를 항상 null로 내려줘서 친구 온라인 표시는 현재 전부 offline

import { apiClient } from './client';
import { parseServerTime } from '@/lib/utils/date';
import { Friend } from '@/types/profile';
import { FriendRequest } from '@/types/friends';

interface FriendRequestResponse {
  request_id: number;
  requester_id: number;
  requester_nickname: string;
  requester_profile_image_url: string | null;
  created_at: string;
}

interface FriendResponse {
  user_id: number;
  nickname: string;
  profile_image_url: string | null;
  status_message: string | null;
  current_room_id: number | null;
}

function toRequestedAgoLabel(createdAt?: string): string {
  if (!createdAt) return '요청';
  const diffMs = Date.now() - parseServerTime(createdAt).getTime();
  const hours = Math.floor(diffMs / 3600_000);
  if (hours < 1) return '방금 요청';
  if (hours < 24) return `${hours}시간 전 요청`;
  return `${Math.floor(hours / 24)}일 전 요청`;
}

// 12.5 친구 요청 보내기 — 400 FRIEND_REQUEST_SELF, 409 FRIEND_REQUEST_DUPLICATED 가능
export async function sendFriendRequest(targetUserId: string): Promise<void> {
  await apiClient('/friends/requests', {
    method: 'POST',
    body: JSON.stringify({ target_user_id: Number(targetUserId) }),
  });
}

// 12.6 받은 친구 요청 목록
export async function fetchReceivedFriendRequests(): Promise<FriendRequest[]> {
  const res = await apiClient<FriendRequestResponse[]>('/friends/requests');
  return res.map((r) => ({
    id: String(r.request_id),
    requesterId: String(r.requester_id),
    nickname: r.requester_nickname,
    profileImageUrl: r.requester_profile_image_url,
    requestedAgoLabel: toRequestedAgoLabel(r.created_at),
  }));
}

// 12.7 수락 / 거절
export async function acceptFriendRequest(requestId: string): Promise<void> {
  await apiClient(`/friends/requests/${requestId}/accept`, { method: 'POST' });
}

export async function rejectFriendRequest(requestId: string): Promise<void> {
  await apiClient(`/friends/requests/${requestId}/reject`, { method: 'POST' });
}

// 12.8 친구 목록 — 공개 방에 들어가 있으면(current_room_id) 'online'으로 표시
export async function fetchFriends(): Promise<Friend[]> {
  const res = await apiClient<FriendResponse[]>('/friends');
  return res.map((f) => ({
    id: String(f.user_id),
    nickname: f.nickname,
    profileImageUrl: f.profile_image_url,
    status: f.current_room_id != null ? 'online' : 'offline',
    statusMessage: f.status_message ?? '',
    currentRoomId: f.current_room_id != null ? String(f.current_room_id) : null,
  }));
}

// 12.9 친구 삭제 (양방향)
export async function removeFriend(userId: string): Promise<void> {
  await apiClient(`/friends/${userId}`, { method: 'DELETE' });
}
