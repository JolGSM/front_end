// 스터디룸 실시간 채팅 + 입장/퇴장 WebSocket 훅 — back_end/room-service/app/routers/websocket.py
// URL: ws://host/rooms/{room_id}/ws?token={access_token} (WebSocket은 Authorization 헤더를 못 써서 쿼리로 전달)
// 백엔드는 토큰 오류/없는 방(1008)·정원 초과(4003)일 때 accept() 전에 close하므로, 브라우저엔 close code가 오지 않고
// 핸드셰이크 자체가 실패함(403) → "열리기 전에 닫힘"을 연결 거부로 처리

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage, Participant } from '@/types/room';
import { getRealtimeToken } from '@/lib/api/auth';

interface UseRoomSocketOptions {
  roomId: string;
  self: Participant;
}

export type RoomSocketError = 'connect_failed' | 'room_deleted' | null;

// gateway(back_end/gateway)는 HTTP만 프록시하고 WebSocket은 중계하지 않음 → room-service(기본 :8007)에 직접 연결
// NEXT_PUBLIC_WS_URL이 없으면 현재 페이지 호스트의 8007 포트로 연결
export function getSocketUrl(roomId: string, token: string | null): string | null {
  if (!token) return null;
  let wsBase = process.env.NEXT_PUBLIC_WS_URL;
  if (!wsBase) {
    // 배포 서버는 같은 사이트의 /ws/rooms/* 를 room-service로 넘김 (back_end/deploy/Caddyfile)
    if (typeof window === 'undefined' || !window.location?.host) return null;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    wsBase = `${protocol}://${window.location.host}/ws`;
  }
  return `${wsBase.replace(/\/$/, '')}/rooms/${roomId}/ws?token=${encodeURIComponent(token)}`;
}

export function useRoomSocket({ roomId, self }: UseRoomSocketOptions) {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<RoomSocketError>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  // onmessage 핸들러는 연결 시점에 한 번 만들어지므로, 닉네임 보정용 참가자 목록은 ref로 최신값을 읽음
  const participantsRef = useRef<Participant[]>([]);
  const selfRef = useRef(self);

  useEffect(() => {
    participantsRef.current = participants;
  }, [participants]);

  useEffect(() => {
    selfRef.current = self;
  }, [self]);

  useEffect(() => {
    let cancelled = false;
    let socket: WebSocket | null = null;

    // 토큰은 httpOnly 쿠키에 있어 JS가 못 읽음 → WebSocket 주소에 붙일 토큰만 Next 서버에서 받아옴
    void getRealtimeToken().then((token) => {
      const url = getSocketUrl(roomId, token);
      if (cancelled || !url) {
        if (!url && !cancelled) setError('connect_failed');
        return;
      }
      try {
        socket = new WebSocket(url);
      } catch {
        return;
      }
      socketRef.current = socket;
      connect(socket);
    });

    const connect = (socket: WebSocket) => {

    let opened = false;
    socket.onopen = () => {
      opened = true;
      setIsConnected(true);
      setError(null);
    };
    socket.onclose = () => {
      setIsConnected(false);
      if (!opened) setError('connect_failed');
    };

    socket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      const userId = data.user_id != null ? String(data.user_id) : '';

      switch (data.type) {
        case 'chat:receive': {
          const known = [selfRef.current, ...participantsRef.current].find((p) => p.id === userId);
          setMessages((prev) => [
            ...prev,
            {
              id: `${userId}-${Date.now()}-${prev.length}`,
              userId,
              nickname: known?.nickname ?? '', // 모르면 비워 둠 — room-context가 /users/{id}로 이름을 찾아 채움
              message: data.content,
              sentAt: new Date().toISOString(),
            },
          ]);
          break;
        }
        case 'room:user_joined':
          setParticipants((prev) =>
            prev.some((p) => p.id === userId) ? prev : [...prev, { id: userId, nickname: data.nickname, isSelf: false }]
          );
          break;
        case 'room:user_left':
          setParticipants((prev) => prev.filter((p) => p.id !== userId));
          break;
        case 'room:deleted':
          setError('room_deleted');
          break;
      }
    };
    };

    return () => {
      cancelled = true;
      socket?.close();
    };
  }, [roomId]);

  // 백엔드는 "내가 들어온 뒤에 입장한 사람"만 room:user_joined로 알려 줌 —
  // 먼저 들어와 있던 사람은 room-context가 방 목록 API로 받아서 여기 합침
  const mergeParticipants = useCallback((list: Participant[]) => {
    setParticipants((prev) => {
      const ids = new Set(prev.map((p) => p.id));
      const added = list.filter((p) => !ids.has(p.id));
      return added.length ? [...prev, ...added] : prev;
    });
  }, []);

  const sendMessage = useCallback((message: string) => {
    if (socketRef.current?.readyState !== WebSocket.OPEN) return;
    socketRef.current.send(JSON.stringify({ type: 'chat:send', content: message }));
  }, []);

  return { isConnected, error, messages, participants, sendMessage, mergeParticipants };
}
