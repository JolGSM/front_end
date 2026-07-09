// 친구(user-service) 도메인 API
// ⚠️ 요청/응답 바디 필드명은 문서에 없어 추정치 — 단, 받은 친구 요청 쪽은 WebSocket 이벤트(room:invited 옆의
// friend:request_received: { request_id, requester_id, requester_nickname })와 필드명을 맞춰 추정 신뢰도를 높임.

import { apiClient } from './client';
import { FriendRequest } from '@/types/friends';

interface FriendRequestResponse {
  request_id: string;
  requester_id: string;
  requester_nickname: string;
  created_at?: string;
}

interface FriendResponse {
  id: string;
  nickname: string;
}

function toRequestedAgoLabel(createdAt?: string): string {
  if (!createdAt) return '요청';
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const hours = Math.floor(diffMs / 3600_000);
  if (hours < 1) return '이제 요청';
  if (hours < 24) return `${hours}시간 전 요청`;
  return `${Math.floor(hours / 24)}일 전 요청`;
}

// 친구 요청 보내기
export async function sendFriendRequest(targetUserId: string): Promise<void> {
  await apiClient<void>('/friends/requests', {
    method: 'POST',
    body: JSON.stringify({ user_id: targetUserId }),
  });
}

// 받은 친구 요청 목록
export async function fetchReceivedFriendRequests(): Promise<FriendRequest[]> {
  const res = await apiClient<FriendRequestResponse[]>('/friends/requests');
  return res.map((r) => ({
    id: r.request_id,
    nickname: r.requester_nickname,
    requestedAgoLabel: toRequestedAgoLabel(r.created_at),
  }));
}

export async function acceptFriendRequest(requestId: string): Promise<void> {
  await apiClient<void>(`/friends/requests/${requestId}/accept`, { method: 'POST' });
}

export async function rejectFriendRequest(requestId: string): Promise<void> {
  await apiClient<void>(`/friends/requests/${requestId}/reject`, { method: 'POST' });
}

// 친구 목록 — ⚠️ 온라인 상태(status)는 실시간 접속 정보를 주는 API가 문서에 없어 우선 전부 'offline'으로 표시
export async function fetchFriends(): Promise<Array<{ id: string; nickname: string; status: 'offline' }>> {
  const res = await apiClient<FriendResponse[]>('/friends');
  return res.map((f) => ({ id: f.id, nickname: f.nickname, status: 'offline' as const }));
}

export async function removeFriend(userId: string): Promise<void> {
  await apiClient<void>(`/friends/${userId}`, { method: 'DELETE' });
}
