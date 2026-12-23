/*스터디룸 실제 입장 화면: 가운데 콘텐츠(방 제목/컨트롤 + 카메라 그리드)만 담당*/
// 좌측 패널·채팅·소켓·카메라 연결은 layout.tsx(RoomProvider)가 관리 — 방을 옮겨도 거기는 안 바뀜
// 본인 카메라만 실제 webcam 연동, 다른 참가자 영상은 화상 API 연동 전까지 자리표시자

'use client';
import { useRouter } from 'next/navigation';
import { RoomHeader } from '@/components/room/RoomHeader';
import { ScreenShareView } from '@/components/room/ScreenShareView';
import { ParticipantGrid } from '@/components/room/ParticipantGrid';
import { useRoom } from './room-context';

export default function StudyRoomPage() {
  const router = useRouter();
  const {
    roomTitle,
    participants,
    videoRef,
    remoteStreams,
    screenShares,
    isScreenSharing,
    toggleScreenShare,
    isMicOn,
    toggleMic,
    isCameraOn,
    isFocusMode,
    toggleFocusMode,
    isOwner,
    isDeleting,
    deleteCurrentRoom,
  } = useRoom();

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
      <RoomHeader
        roomTitle={roomTitle}
        participantCount={participants.length}
        isFullscreen={isFocusMode}
        onToggleFullscreen={toggleFocusMode}
        isScreenSharing={isScreenSharing}
        onToggleScreenShare={toggleScreenShare}
        isMicOn={isMicOn}
        onToggleMic={toggleMic}
        onLeave={() => router.push('/study-room')}
        onDelete={isOwner ? deleteCurrentRoom : undefined}
        isDeleting={isDeleting}
      />
      <ScreenShareView shares={screenShares} participants={participants} />
      <ParticipantGrid participants={participants} selfVideoRef={videoRef} isCameraOn={isCameraOn} remoteStreams={remoteStreams} />
    </div>
  );
}
