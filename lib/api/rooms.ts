// 화상 스터디룸(room-service) REST API
// 문서 7절에 입장(join)/비밀번호/join_token 흐름은 정확히 나와 있어 그대로 따름.
// ⚠️ 방 생성/목록/상세/채팅내역 응답 필드명은 문서에 없어 캘린더·인증과 같은 snake_case 관례로 추정함.

import { apiClient } from './client';
import { ChatMessage, RoomCreateInput, RoomPreview, RoomSummary } from '@/types/room';

// ⚠️ icon은 이모지 또는 업로드한 이미지의 data URL — 백엔드 스키마에 아예 없는 프론트 전용 개념이라
// 응답에 없을 걸 가정하고 기본값으로 채움. 이미지를 올렸을 땐 data URL이 그대로 JSON에 실려서 요청이 커질 수 있는데,
// 실제로 만들 땐 파일을 별도 업로드(멀티파트/presigned URL)하고 URL만 주고받는 방식으로 바꿔야 함
const DEFAULT_ICON = '🎙️';

interface RoomResponse {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  visibility: string; // "public" | "private" 로 추정
  max_participants: number;
  participant_count: number;
  camera_required?: boolean;
  status?: string; // "in_progress" | "waiting" 로 추정
  participants?: { user_id: string; nickname: string }[];
}

interface ChatMessageResponse {
  id?: string;
  user_id: string;
  nickname?: string;
  content: string;
  sent_at: string;
}

const STATUS_MAP: Record<string, RoomPreview['status']> = {
  in_progress: '진행 중',
  waiting: '대기 중',
};

function toRoomSummary(res: RoomResponse): RoomSummary {
  return {
    id: res.id,
    name: res.name,
    icon: res.icon ?? DEFAULT_ICON,
    category: res.visibility === 'private' ? '비공개' : '공개',
    participantCount: res.participant_count,
    isJoined: false,
    isPrivate: res.visibility === 'private',
  };
}

function toRoomPreview(res: RoomResponse): RoomPreview {
  return {
    id: res.id,
    name: res.name,
    icon: res.icon ?? DEFAULT_ICON,
    description: res.description ?? '',
    status: (res.status && STATUS_MAP[res.status]) || '진행 중',
    entryMethod: res.visibility === 'private' ? '비밀번호 필요' : '누구나 입장 가능',
    cameraRequirement: res.camera_required ? '필수 켜짐' : '선택',
    maxParticipants: res.max_participants,
    previewParticipants: (res.participants ?? []).map((p) => ({ id: p.user_id, nickname: p.nickname })),
  };
}

export async function fetchRooms(): Promise<RoomSummary[]> {
  const res = await apiClient<RoomResponse[]>('/rooms');
  return res.map(toRoomSummary);
}

export async function fetchRoom(roomId: string): Promise<RoomPreview> {
  const res = await apiClient<RoomResponse>(`/rooms/${roomId}`);
  return toRoomPreview(res);
}

export async function createRoom(input: RoomCreateInput): Promise<RoomPreview> {
  const res = await apiClient<RoomResponse>('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      icon: input.icon,
      description: input.description,
      visibility: input.visibility === '비공개' ? 'private' : 'public',
      password: input.visibility === '비공개' ? input.password : undefined,
      max_participants: Number.parseInt(input.maxParticipants, 10) || 8,
      camera_required: input.cameraRequired,
    }),
  });
  return toRoomPreview(res);
}

// 방 입장 토큰 발급 — 비공개 방만 password 필요 (문서 7절)
export async function joinRoom(roomId: string, password?: string): Promise<string> {
  const res = await apiClient<{ join_token: string }>(`/rooms/${roomId}/join`, {
    method: 'POST',
    body: password ? JSON.stringify({ password }) : undefined,
  });
  return res.join_token;
}

export async function fetchRoomMessages(roomId: string): Promise<ChatMessage[]> {
  const res = await apiClient<ChatMessageResponse[]>(`/rooms/${roomId}/messages`);
  return res.map((m) => ({
    id: m.id ?? `${m.user_id}-${m.sent_at}`,
    userId: m.user_id,
    nickname: m.nickname ?? m.user_id,
    message: m.content,
    sentAt: m.sent_at,
  }));
}
