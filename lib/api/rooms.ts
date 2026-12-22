// 화상 스터디룸 REST API — back_end/room-service/app/routers/rooms.py
// ⚠️ 백엔드 방에는 아이콘/소개/카메라 필수 여부/최대 인원 설정이 없음 — 아이콘은 프론트 로컬 보정(room-icon.ts),
// 최대 인원은 서버 고정값 9명(MAX_ROOM_PARTICIPANTS)을 씀. 생성 시엔 name/is_private/password만 보냄.

import { apiClient } from './client';
import { ApiError } from '@/types/api';
import { ChatMessage, MAX_ROOM_PARTICIPANTS, RoomCreateInput, RoomInvite, RoomPreview, RoomSummary } from '@/types/room';
import { getRoomIconOverride } from '@/lib/utils/room-icon';

const DEFAULT_ICON = '🎙️';

interface RoomResponse {
  room_id: number;
  owner_id: number;
  name: string;
  is_private: boolean;
  is_active: boolean;
  participant_count: number;
  participants_preview?: { user_id: number; nickname: string }[];
  created_at: string;
}

interface ChatMessageResponse {
  message_id: number;
  room_id: number;
  user_id: number;
  content: string;
  sent_at: string;
}

function iconOf(roomId: string): string {
  return getRoomIconOverride(roomId) ?? DEFAULT_ICON;
}

function toRoomSummary(res: RoomResponse): RoomSummary {
  const id = String(res.room_id);
  return {
    id,
    ownerId: String(res.owner_id),
    name: res.name,
    icon: iconOf(id),
    category: res.is_private ? '비공개' : '공개',
    participantCount: res.participant_count,
    isJoined: false,
    isPrivate: res.is_private,
    previewParticipants: (res.participants_preview ?? []).map((p) => ({ id: String(p.user_id), nickname: p.nickname })),
  };
}

export function summaryToPreview(room: RoomSummary): RoomPreview {
  return {
    id: room.id,
    ownerId: room.ownerId,
    name: room.name,
    icon: room.icon,
    description: '',
    status: room.participantCount > 0 ? '진행 중' : '대기 중',
    entryMethod: room.isPrivate ? '비밀번호 필요' : '누구나 입장 가능',
    cameraRequirement: '선택',
    maxParticipants: MAX_ROOM_PARTICIPANTS,
    participantCount: room.participantCount,
    previewParticipants: room.previewParticipants ?? [],
  };
}

// 룸 목록
export async function fetchRooms(): Promise<RoomSummary[]> {
  return (await apiClient<RoomResponse[]>('/rooms')).map(toRoomSummary);
}

// 룸 단건 조회 (참여자 미리보기는 없음)
export async function fetchRoom(roomId: string): Promise<RoomPreview> {
  return summaryToPreview(toRoomSummary(await apiClient<RoomResponse>(`/rooms/${roomId}`)));
}

// 룸 생성 — 400 ROOM_PASSWORD_REQUIRED 가능
export async function createRoom(input: RoomCreateInput): Promise<RoomSummary> {
  const isPrivate = input.visibility === '비공개';
  const res = await apiClient<RoomResponse>('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      is_private: isPrivate,
      ...(isPrivate && { password: input.password }),
    }),
  });
  return toRoomSummary(res);
}

// 입장 토큰 발급 — 공개 방/초대받은 방은 password 없이, 비공개 방은 password
// 403 ROOM_INVALID_PASSWORD, 400 ROOM_PASSWORD_REQUIRED, 409 ROOM_FULL, 404 ROOM_NOT_FOUND 가능
// join_token은 화상(LiveKit) 토큰이라 백엔드에 LIVEKIT_* 설정이 없으면 503 ROOM_VIDEO_UNAVAILABLE이 옴 —
// 이 에러는 비밀번호/정원 검사를 모두 통과한 뒤에만 나므로(room_service.join_room) 입장 허용으로 보고 토큰 없이(null) 진행
export interface JoinInfo {
  token: string;
  roomUrl: string | null; // 백엔드가 방 URL을 안 주는(구버전) 경우 null → 화상 없이 진행
}

export async function joinRoom(roomId: string, password?: string): Promise<JoinInfo | null> {
  try {
    const res = await apiClient<{ join_token: string; livekit_url?: string | null; room_url?: string | null }>(`/rooms/${roomId}/join`, {
      method: 'POST',
      body: JSON.stringify(password ? { password } : {}),
    });
    return { token: res.join_token, roomUrl: res.livekit_url ?? res.room_url ?? null };
  } catch (err) {
    if (err instanceof ApiError && err.code === 'ROOM_VIDEO_UNAVAILABLE') return null;
    throw err;
  }
}

// 채팅 내역 — 응답에 nickname이 없어서 호출하는 쪽이 아는 참가자 목록으로 보정
export async function fetchRoomMessages(roomId: string): Promise<ChatMessage[]> {
  const res = await apiClient<ChatMessageResponse[]>(`/rooms/${roomId}/messages`);
  return res.map((m) => ({
    id: String(m.message_id),
    userId: String(m.user_id),
    nickname: '',
    message: m.content,
    sentAt: m.sent_at,
  }));
}

// 방 초대 보내기 — 403 ROOM_INVITE_NOT_FRIEND, ROOM_INVITE_NOT_PARTICIPANT 가능
export async function sendRoomInvite(roomId: string, friendUserId: string): Promise<void> {
  await apiClient(`/rooms/${roomId}/invites`, {
    method: 'POST',
    body: JSON.stringify({ friend_user_id: Number(friendUserId) }),
  });
}

// 스터디룸 삭제 — 방장만 가능. 성공 204(본문 없음), 403 방장 아님, 404 이미 없음
// 백엔드가 방 안의 참여자 모두에게 room:deleted를 보내 자동 퇴장시킴
// 에러 코드가 서비스마다 다를 수 있어 HTTP 상태로 코드를 맞춰서 던짐
export async function deleteRoom(roomId: string): Promise<void> {
  try {
    await apiClient<void>(`/rooms/${roomId}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) throw new ApiError('ROOM_FORBIDDEN', err.message, 403);
    if (err instanceof ApiError && err.status === 404) throw new ApiError('ROOM_NOT_FOUND', err.message, 404);
    throw err;
  }
}

export function deleteRoomErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'ROOM_FORBIDDEN':
      return '방장만 스터디룸을 삭제할 수 있습니다';
    case 'ROOM_NOT_FOUND':
      return '이미 삭제된 스터디룸입니다';
    default:
      return '스터디룸을 삭제하지 못했습니다. 잠시 후 다시 시도해주세요';
  }
}

// 방이 없어졌는지 (404 / ROOM_NOT_FOUND) — 다른 오류(네트워크 등)는 "없어짐"으로 보지 않음
export function isRoomGoneError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 404 || err.code === 'ROOM_NOT_FOUND');
}

// 받은 초대 목록 (만료 안 된 pending만)
// ⚠️ 백엔드는 방이 없어져도 그 방의 초대를 지우지 않음 → 없어진 방의 초대까지 내려옴
//   - 방장이 삭제(DELETE /rooms/{id}): 방이 DB에서 지워져 GET /rooms/{id}가 404
//   - 모두 나가서 닫힘(websocket.py → repo.deactivate): 방은 남고 is_active=false라 GET은 200이지만 입장은 ROOM_NOT_FOUND
// 그래서 초대마다 GET /rooms/{id}로 확인해서 404이거나 is_active=false인 방의 초대는 빼고 돌려줌
export async function fetchRoomInvites(): Promise<RoomInvite[]> {
  const invites = await fetchRawRoomInvites();
  const roomIds = [...new Set(invites.map((i) => i.roomId))];
  const goneRoomIds = new Set<string>();
  await Promise.all(
    roomIds.map((roomId) =>
      apiClient<{ is_active?: boolean }>(`/rooms/${roomId}`)
        .then((room) => {
          if (room?.is_active === false) goneRoomIds.add(roomId);
        })
        .catch((err) => {
          if (isRoomGoneError(err)) goneRoomIds.add(roomId);
        })
    )
  );
  return invites.filter((i) => !goneRoomIds.has(i.roomId));
}

async function fetchRawRoomInvites(): Promise<RoomInvite[]> {
  const res = await apiClient<
    {
      invite_id: number;
      room_id: number;
      room_name: string;
      inviter_id: number;
      inviter_nickname: string;
      status: string;
      expires_at: string;
    }[]
  >('/rooms/invites');
  return res.map((i) => ({
    id: String(i.invite_id),
    roomId: String(i.room_id),
    roomName: i.room_name,
    inviterNickname: i.inviter_nickname,
    expiresAt: i.expires_at,
  }));
}

// join 실패 사유를 사용자 문구로 변환
export function joinErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'ROOM_INVALID_PASSWORD':
      return '비밀번호가 올바르지 않습니다';
    case 'ROOM_PASSWORD_REQUIRED':
      return '비밀번호를 입력해주세요';
    case 'ROOM_FULL':
      return `방이 가득 찼습니다 (최대 ${MAX_ROOM_PARTICIPANTS}명)`;
    case 'ROOM_NOT_FOUND':
      return '삭제된 스터디룸이에요';
    default:
      return '방에 입장하지 못했습니다';
  }
}
