// 룸 세션 상태(웹캠, 소켓, 전체화면 토글)를 한 곳에서 관리
// isFocusMode는 React state가 아니라 URL 쿼리(?focus=1)로 관리함 — layout.tsx가 리마운트되더라도
// (다른 채널로 이동할 때 실제로 그런 일이 있었음) URL만 보고 항상 같은 값을 읽을 수 있어서 더 확실함

'use client';
import { createContext, RefObject, useContext } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCameraDetection } from '@/hooks/useCameraDetection';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { ChatMessage, Participant } from '@/types/room';
import { MOCK_ROOMS } from '@/lib/mock/rooms.mock';

// ⚠️ 로그인 연동 전까지 닉네임은 비워둠 — 인증 붙으면 로그인한 사용자 닉네임으로 교체
const SELF: Participant = { id: 'self', nickname: '', isSelf: true };

interface RoomContextValue {
  roomId: string;
  roomTitle: string;
  self: Participant;
  participants: Participant[];
  messages: ChatMessage[];
  sendMessage: (message: string) => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  isCameraOn: boolean;
  isFocusMode: boolean;
  toggleFocusMode: () => void;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const { roomId } = useParams<{ roomId: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFocusMode = searchParams.get('focus') === '1';

  const { videoRef, isCameraOn } = useCameraDetection();
  const { participants, messages, sendMessage } = useRoomSocket({ roomId, self: SELF });

  const roomTitle = MOCK_ROOMS.find((room) => room.id === roomId)?.name ?? '스터디룸';

  const toggleFocusMode = () => {
    router.push(isFocusMode ? pathname : `${pathname}?focus=1`);
  };

  const value: RoomContextValue = {
    roomId,
    roomTitle,
    self: SELF,
    participants,
    messages,
    sendMessage,
    videoRef,
    isCameraOn,
    isFocusMode,
    toggleFocusMode,
  };

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoom() {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error('useRoom은 RoomProvider 안에서만 쓸 수 있음');
  return ctx;
}
