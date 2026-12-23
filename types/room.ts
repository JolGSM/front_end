// 스터디룸(화상/채팅) 도메인 타입

// 스터디룸 한 곳당 최대 인원 — 방 생성 폼 입력 검증과 입장 가능 여부 판단에 공통으로 씀
export const MAX_ROOM_PARTICIPANTS = 9;

// 로비 목록에 뜨는 룸 한 줄
export interface RoomSummary {
  id: string;
  ownerId: string; // 방장 user_id — 방장만 삭제 버튼을 봄
  name: string;
  icon: string; // 방 만들 때 고른 이모지 (기본값 "🎙️")
  category: string; // "영어 · 매일 오전"
  participantCount: number;
  isJoined: boolean; // "참여 중인 룸"인지 "공개 룸"인지
  isPrivate: boolean; // 다른 방에서 이 방으로 바로 이동할 때 비밀번호를 물어야 하는지
  previewParticipants?: { id: string; nickname: string }[]; // 목록 응답의 participants_preview (최대 5명)
}

// 받은 방 초대 (GET /rooms/invites)
export interface RoomInvite {
  id: string;
  roomId: string;
  roomName: string;
  inviterNickname: string;
  expiresAt: string;
}

// 로비 우측 미리보기 패널에 필요한 상세 정보
export interface RoomPreview {
  id: string;
  ownerId: string;
  name: string;
  icon: string;
  description: string;
  status: '진행 중' | '대기 중';
  entryMethod: string; // "누구나 입장 가능"
  cameraRequirement: string; // "필수 켜짐"
  maxParticipants: number;
  participantCount: number;
  previewParticipants: { id: string; nickname: string }[];
}

// "스터디룸 만들기" 폼에서 입력받는 값
export interface RoomCreateInput {
  name: string;
  icon: string; // 이름 옆 아이콘으로 쓸 이모지 — 이모지 피커에서 자유롭게 선택
  description: string;
  visibility: '공개' | '비공개';
  maxParticipants: string; // "8명" (표시용 자유 입력)
  password: string; // visibility가 '비공개'일 때만 의미 있음
  invitedFriends: string[];
  cameraRequired: boolean;
  focusStatusShared: boolean;
}

export interface Participant {
  id: string;
  nickname: string;
  isSelf: boolean;
  profileImageUrl?: string | null; // 서버 프로필 사진 (내 사진은 브라우저 저장본이 우선)
}

export interface ChatMessage {
  id: string;
  userId: string;
  nickname: string;
  message: string;
  sentAt: string; // ISO 8601
}
