// 스터디룸(화상/채팅) 도메인 타입

// 로비 목록에 뜨는 룸 한 줄
export interface RoomSummary {
  id: string;
  name: string;
  category: string; // "영어 · 매일 오전"
  participantCount: number;
  isJoined: boolean; // "참여 중인 룸"인지 "공개 룸"인지
  isPrivate: boolean; // 다른 방에서 이 방으로 바로 이동할 때 비밀번호를 물어야 하는지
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

// "스터디룸 만들기" 폼에서 입력받는 값
export interface RoomCreateInput {
  name: string;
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
}

export interface ChatMessage {
  id: string;
  userId: string;
  nickname: string;
  message: string;
  sentAt: string; // ISO 8601
}
