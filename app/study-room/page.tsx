/*스터디룸 로비: 참여 중인 룸 / 공개 룸 목록 + 선택한 룸 미리보기*/
// "룸 입장하기"를 눌러야 실제 카메라+채팅 화면(/study-room/[roomId])으로 이동함
// ⚠️ 룸 생성/삭제, 실제 목록 조회는 room-service 연동 전까지 lib/mock/rooms.mock.ts 값 사용

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { RoomSidebar } from '@/components/room/RoomSidebar';
import { RoomPreviewPanel } from '@/components/room/RoomPreviewPanel';
import { MOCK_ROOM_PREVIEWS, MOCK_ROOMS } from '@/lib/mock/rooms.mock';

export default function StudyRoomLobbyPage() {
  const router = useRouter();
  const [selectedRoomId, setSelectedRoomId] = useState(MOCK_ROOMS[0].id);

  const preview = MOCK_ROOM_PREVIEWS[selectedRoomId];

  return (
    <div className="flex">
      <Header />

      <RoomSidebar rooms={MOCK_ROOMS} selectedRoomId={selectedRoomId} onSelectRoom={setSelectedRoomId} />

      {preview && (
        <RoomPreviewPanel
          preview={preview}
          onBack={() => router.push('/dashboard')}
          onJoin={() => router.push(`/study-room/${preview.id}`)}
        />
      )}
    </div>
  );
}
