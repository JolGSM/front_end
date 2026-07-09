// 스터디룸 로비용 임의 목업 데이터
// ⚠️ 방 생성/삭제/실제 목록 조회는 room-service 연동 전까지 다루지 않음 (백엔드 연동 시 교체)

import { RoomPreview, RoomSummary } from '@/types/room';

export const MOCK_ROOMS: RoomSummary[] = [
  { id: 'd150-study', name: '수능 D-150 스터디', category: '수능 · 종일', participantCount: 4, isJoined: true, isPrivate: false },
  { id: 'toeic-900', name: '토익 900 목표방', category: '영어 · 매일 오전', participantCount: 3, isJoined: false, isPrivate: false },
  { id: 'exam-prep', name: '공시 준비 스터디', category: '공무원시험 · 종일', participantCount: 6, isJoined: false, isPrivate: false },
  { id: 'cert-cram', name: '자격증 벼락치기', category: '자격증 · 저녁', participantCount: 2, isJoined: false, isPrivate: false },
  { id: 'coding-test', name: '코딩테스트 스터디', category: 'IT · 심야', participantCount: 5, isJoined: false, isPrivate: false },
  { id: 'quiet-room', name: '조용한 독서실', category: '자유 · 종일', participantCount: 8, isJoined: false, isPrivate: false },
  { id: 'miracle-morning', name: '미라클 모닝반', category: '자유 · 새벽', participantCount: 4, isJoined: false, isPrivate: false },
  { id: 'secret-room', name: '비밀 스터디룸', category: '비공개 · 초대제', participantCount: 2, isJoined: false, isPrivate: true },
];

// ⚠️ 목업 전용 — 백엔드 미연결 시 비공개 방 입장 데모를 위한 평문 비밀번호 (실서비스에서는 joinRoom API가 검증)
export const MOCK_ROOM_PASSWORDS: Record<string, string> = {
  'secret-room': '1234',
};

export const MOCK_ROOM_PREVIEWS: Record<string, RoomPreview> = {
  'd150-study': {
    id: 'd150-study',
    name: '수능 D-150 스터디',
    description: '함께 집중하는 수능 대비 스터디룸 · 카메라 필수',
    status: '진행 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '필수 켜짐',
    maxParticipants: 8,
    previewParticipants: [
      { id: 'self', nickname: '민수' },
      { id: 'u2', nickname: '지원' },
      { id: 'u3', nickname: '현우' },
      { id: 'u4', nickname: '서연' },
    ],
  },
  'toeic-900': {
    id: 'toeic-900',
    name: '토익 900 목표방',
    description: '매일 오전 토익 실전 문제 풀이 스터디',
    status: '진행 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '선택',
    maxParticipants: 6,
    previewParticipants: [
      { id: 'u5', nickname: '수진' },
      { id: 'u6', nickname: '재현' },
      { id: 'u7', nickname: '하은' },
    ],
  },
  'exam-prep': {
    id: 'exam-prep',
    name: '공시 준비 스터디',
    description: '공무원 시험 준비생들의 종일 집중 스터디룸',
    status: '진행 중',
    entryMethod: '승인 후 입장',
    cameraRequirement: '필수 켜짐',
    maxParticipants: 10,
    previewParticipants: [
      { id: 'u8', nickname: '동현' },
      { id: 'u9', nickname: '유진' },
      { id: 'u10', nickname: '민재' },
      { id: 'u11', nickname: '소율' },
      { id: 'u12', nickname: '태윤' },
      { id: 'u13', nickname: '가은' },
    ],
  },
  'cert-cram': {
    id: 'cert-cram',
    name: '자격증 벼락치기',
    description: '시험 D-day 임박한 사람들끼리 저녁 집중반',
    status: '대기 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '선택',
    maxParticipants: 4,
    previewParticipants: [
      { id: 'u14', nickname: '지훈' },
      { id: 'u15', nickname: '나연' },
    ],
  },
  'coding-test': {
    id: 'coding-test',
    name: '코딩테스트 스터디',
    description: '심야 시간대 알고리즘 문제풀이 스터디',
    status: '진행 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '선택',
    maxParticipants: 8,
    previewParticipants: [
      { id: 'u16', nickname: '준서' },
      { id: 'u17', nickname: '예은' },
      { id: 'u18', nickname: '시우' },
      { id: 'u19', nickname: '다인' },
      { id: 'u20', nickname: '우진' },
    ],
  },
  'quiet-room': {
    id: 'quiet-room',
    name: '조용한 독서실',
    description: '채팅 없이 카메라로만 서로 존재를 확인하는 조용한 방',
    status: '진행 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '필수 켜짐',
    maxParticipants: 12,
    previewParticipants: [
      { id: 'u21', nickname: '하람' },
      { id: 'u22', nickname: '건우' },
      { id: 'u23', nickname: '서아' },
      { id: 'u24', nickname: '주원' },
      { id: 'u25', nickname: '은서' },
      { id: 'u26', nickname: '도윤' },
      { id: 'u27', nickname: '채원' },
      { id: 'u28', nickname: '유준' },
    ],
  },
  'miracle-morning': {
    id: 'miracle-morning',
    name: '미라클 모닝반',
    description: '새벽 기상 인증 후 함께 공부하는 방',
    status: '대기 중',
    entryMethod: '누구나 입장 가능',
    cameraRequirement: '선택',
    maxParticipants: 6,
    previewParticipants: [
      { id: 'u29', nickname: '리안' },
      { id: 'u30', nickname: '서현' },
      { id: 'u31', nickname: '준영' },
      { id: 'u32', nickname: '하윤' },
    ],
  },
  'secret-room': {
    id: 'secret-room',
    name: '비밀 스터디룸',
    description: '초대받은 사람만 비밀번호로 들어오는 조용한 방',
    status: '진행 중',
    entryMethod: '비밀번호 필요',
    cameraRequirement: '선택',
    maxParticipants: 6,
    previewParticipants: [
      { id: 'u33', nickname: '해나' },
      { id: 'u34', nickname: '도경' },
    ],
  },
};
