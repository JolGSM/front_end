/*스터디룸 실제 입장 화면: 참가자 카메라 그리드 + 실시간 채팅(WebSocket)*/
// 로비(/study-room)에서 "룸 입장하기"를 눌러야 여기로 옴
// 본인 카메라만 실제 webcam 연동, 다른 참가자 영상은 화상 API 연동 전까지 자리표시자
// 채팅/입장·퇴장은 room-service WebSocket(chat:send, chat:receive, room:user_joined, room:user_left)로 실시간 처리

'use client';
import { useParams, useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { RoomHeader } from '@/components/room/RoomHeader';
import { ParticipantGrid } from '@/components/room/ParticipantGrid';
import { ChatPanel } from '@/components/room/ChatPanel';
import { useCameraDetection } from '@/hooks/useCameraDetection';
import { useRoomSocket } from '@/hooks/useRoomSocket';
import { Participant } from '@/types/room';
import { MOCK_ROOMS } from '@/lib/mock/rooms.mock';

// ⚠️ 로그인 연동 전까지 닉네임은 비워둠 — 인증 붙으면 로그인한 사용자 닉네임으로 교체
const SELF: Participant = { id: 'self', nickname: '', isSelf: true };

export default function StudyRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const router = useRouter();
  const { videoRef, isCameraOn } = useCameraDetection();
  const { participants, messages, sendMessage } = useRoomSocket({ roomId, self: SELF });

  const roomTitle = MOCK_ROOMS.find((room) => room.id === roomId)?.name ?? '스터디룸';

  return (
    <div className="flex">
      <Header />

      <div className="flex flex-1 flex-col">
        <RoomHeader
          roomTitle={roomTitle}
          participantCount={participants.length}
          onLeave={() => router.push('/study-room')}
        />
        <ParticipantGrid participants={participants} selfVideoRef={videoRef} isCameraOn={isCameraOn} />
      </div>

      <ChatPanel messages={messages} selfUserId={SELF.id} onSendMessage={sendMessage} />
    </div>
  );
}
