// 좌측 패널(전체화면 여부에 따라 Header ↔ VoiceChannelSidebar)과 우측 채팅은 여기서 그림
// 이 레이아웃은 roomId만 바뀌는 이동(다른 채널 클릭)에서는 다시 마운트되지 않으므로
// 전체화면 상태·카메라 연결이 방을 옮겨도 유지됨. page.tsx는 가운데 콘텐츠(제목+카메라 그리드)만 담당

'use client';
import { Header } from '@/components/common/Header';
import { VoiceChannelSidebar } from '@/components/room/VoiceChannelSidebar';
import { ChatPanel } from '@/components/room/ChatPanel';
import { CameraPermissionGate } from '@/components/room/CameraPermissionGate';
import { RoomProvider, useRoom } from './room-context';

function StudyRoomLayoutContent({ children }: { children: React.ReactNode }) {
  const {
    roomId,
    roomTitle,
    roomIcon,
    self,
    participants,
    messages,
    sendMessage,
    isFocusMode,
    cameraPermission,
    allowCamera,
    skipCamera,
    socketError,
    callDisconnectReason,
  } = useRoom();

  const socketErrorMessage =
    socketError === 'connect_failed'
      ? '실시간 연결에 실패했습니다 (로그인 만료, 종료된 방 또는 정원 초과)'
      : socketError === 'room_deleted'
        ? '방장이 스터디룸을 삭제했습니다. 잠시 후 목록으로 이동합니다'
        : callDisconnectReason === 'duplicate'
          ? '다른 탭(또는 기기)에서 이 방에 들어가서 여기 화상 연결이 끊겼습니다'
          : null;

  // 카메라 권한을 아직 결정하지 않았으면 사이드바/채팅 없이 안내 화면만 전체 화면으로 보여줌
  if (cameraPermission === 'pending') {
    return <CameraPermissionGate onAllow={allowCamera} onSkip={skipCamera} />;
  }

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden md:flex-row">
      {socketErrorMessage && (
        <p className="absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-red-50 px-4 py-1.5 text-xs text-red-600 shadow dark:bg-red-500/10 dark:text-red-400">
          {socketErrorMessage}
        </p>
      )}
      {isFocusMode ? (
        <div className="hidden md:flex">
          <VoiceChannelSidebar
            roomId={roomId}
            roomTitle={roomTitle}
            roomIcon={roomIcon}
            participants={participants}
            selfNickname={self.nickname}
          />
        </div>
      ) : (
        <Header />
      )}

      {/* lg(1024px) 미만: 카메라 위 / 채팅 아래, 이상: 나란히 */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
        {children}
        <ChatPanel messages={messages} selfUserId={self.id} onSendMessage={sendMessage} />
      </div>
    </div>
  );
}

export default function StudyRoomLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoomProvider>
      <StudyRoomLayoutContent>{children}</StudyRoomLayoutContent>
    </RoomProvider>
  );
}
