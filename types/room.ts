// 스터디룸(화상/채팅) 도메인 타입

// 로비 목록에 뜨는 룸 한 줄
export interface RoomSummary {
  id: string;
  name: string;
  category: string; // "영어 · 매일 오전"
  participantCount: number;
  isJoined: boolean; // "참여 중인 룸"인지 "공개 룸"인지
}

// 로비 우측 미리보기 패널에 필요한 상세 정보
export interface RoomPreview {
  id: string;
  name: string;
  description: string;
  status: '진행 중' | '대기 중';
  entryMethod: string; // "누구나 입장 가능"
  cameraRequirement: string; // "필수 켜짐"
  maxParticipants: number;
  previewParticipants: { id: string; nickname: string }[];
}

export interface Participant {
  id: string;
  nickname: string;
  isSelf: boolean;
}

export interface ChatMessage {
  id: string;
  userId: string;
  nickname: string;
  message: string;
  sentAt: string; // ISO 8601
}
