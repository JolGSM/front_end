// 스터디룸 실시간 채팅 + 입장/퇴장 WebSocket 훅 (room-service)
// 문서 6~7절 기준: 메시지 봉투는 { type, ... } 형태이고, gateway가 아니라 room-service에 직접(/ws/rooms/) 연결됨.
// 인증은 access_token을 쿼리 파라미터로 전달 (WebSocket은 Authorization 헤더를 못 씀).

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage, Participant } from '@/types/room';
import { getAccessToken } from '@/lib/auth/token-storage';

interface UseRoomSocketOptions {
  roomId: string;
  self: Participant;
}

// ⚠️ nginx는 /ws/rooms/를 room-service로 직접 프록시하고 gateway(NEXT_PUBLIC_API_URL)와는 별개 경로임.
// 전용 NEXT_PUBLIC_WS_URL이 있으면 그걸 쓰고, 없으면 로컬 개발 편의상 API_URL에서 유추함.
function getSocketUrl(roomId: string): string | null {
  const wsBase = process.env.NEXT_PUBLIC_WS_URL ?? process.env.NEXT_PUBLIC_API_URL?.replace(/^http/, 'ws');
  if (!wsBase) return null;

  const token = getAccessToken();
  if (!token) return null;

  return `${wsBase}/rooms/${roomId}/ws?token=${token}`;
}

export function useRoomSocket({ roomId, self }: UseRoomSocketOptions) {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([self]);

  useEffect(() => {
    const url = getSocketUrl(roomId);
    if (!url) return; // 백엔드 주소 또는 로그인 토큰 미설정 — 연결 시도 안 함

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
      const data = JSON.parse(event.data);

      switch (data.type) {
        case 'chat:receive':
          setMessages((prev) => [
            ...prev,
            {
              id: `${data.user_id}-${Date.now()}`,
              userId: data.user_id,
              // 서버가 nickname을 안 내려주므로, 이미 알고 있는 참가자 목록에서 찾아서 보정
              nickname: participants.find((p) => p.id === data.user_id)?.nickname ?? data.user_id,
              message: data.content,
              sentAt: new Date().toISOString(),
            },
          ]);
          break;
        case 'room:user_joined':
          setParticipants((prev) =>
            prev.some((p) => p.id === data.user_id)
              ? prev
              : [...prev, { id: data.user_id, nickname: data.nickname, isSelf: false }]
          );
          break;
        case 'room:user_left':
          setParticipants((prev) => prev.filter((p) => p.id !== data.user_id));
          break;
      }
    };

    return () => socket.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const sendMessage = useCallback((message: string) => {
    if (socketRef.current?.readyState !== WebSocket.OPEN) return;
    socketRef.current.send(JSON.stringify({ type: 'chat:send', content: message }));
  }, []);

  return { isConnected, messages, participants, sendMessage };
}
