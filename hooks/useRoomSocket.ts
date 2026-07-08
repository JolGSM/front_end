// 스터디룸 실시간 채팅 + 입장/퇴장 WebSocket 훅 (room-service)
// ⚠️ 소켓 경로와 메시지 봉투 형식({ event, data })은 아직 API 명세서로 확인 전이라 추측값임.
// 이벤트 4종만 명세서와 동일하게 맞춤: chat:send, chat:receive, room:user_joined, room:user_left

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage, Participant } from '@/types/room';

interface UseRoomSocketOptions {
  roomId: string;
  self: Participant;
}

// NEXT_PUBLIC_API_URL이 없으면 null 반환 — 빈 문자열로 상대경로 URL을 만들면
// WebSocket 생성자가 동기적으로 예외를 던져서 화면 전체(채팅 입력 포함)가 깨짐
function getSocketUrl(roomId: string): string | null {
  const httpBase = process.env.NEXT_PUBLIC_API_URL;
  if (!httpBase) return null;

  const wsBase = httpBase.replace(/^http/, 'ws');
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return `${wsBase}/api/v1/rooms/${roomId}/ws${token ? `?token=${token}` : ''}`;
}

export function useRoomSocket({ roomId, self }: UseRoomSocketOptions) {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([self]);

  useEffect(() => {
    const url = getSocketUrl(roomId);
    if (!url) return; // 백엔드 주소(NEXT_PUBLIC_API_URL) 미설정 — 연결 시도 안 함

    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      return; // 잘못된 주소로 소켓 생성 자체가 실패한 경우 조용히 스킵
    }
    socketRef.current = socket;

    socket.onopen = () => setIsConnected(true);
    socket.onclose = () => setIsConnected(false);

    socket.onmessage = (event) => {
      const { event: eventName, data } = JSON.parse(event.data);

      if (eventName === 'chat:receive') {
        const message: ChatMessage = {
          id: `${data.user_id}-${data.sent_at}`,
          userId: data.user_id,
          nickname: data.nickname,
          message: data.message,
          sentAt: data.sent_at,
        };
        setMessages((prev) => [...prev, message]);
      } else if (eventName === 'room:user_joined') {
        setParticipants((prev) =>
          prev.some((p) => p.id === data.user_id)
            ? prev
            : [...prev, { id: data.user_id, nickname: data.nickname, isSelf: false }]
        );
      } else if (eventName === 'room:user_left') {
        setParticipants((prev) => prev.filter((p) => p.id !== data.user_id));
      }
    };

    return () => socket.close();
  }, [roomId]);

  const sendMessage = useCallback(
    (message: string) => {
      if (socketRef.current?.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(
        JSON.stringify({ event: 'chat:send', data: { room_id: roomId, message } })
      );
    },
    [roomId]
  );

  return { isConnected, messages, participants, sendMessage };
}
