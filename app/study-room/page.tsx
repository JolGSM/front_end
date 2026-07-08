/*스터디룸 로비: 참여 중인 룸 / 공개 룸 목록 + 선택한 룸 미리보기*/
// "룸 입장하기"를 눌러야 실제 카메라+채팅 화면(/study-room/[roomId])으로 이동함
// ⚠️ 룸 생성/삭제, 실제 목록 조회는 room-service 연동 전까지 lib/mock/rooms.mock.ts + 로컬 상태로 동작

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { RoomSidebar } from '@/components/room/RoomSidebar';
import { RoomPreviewPanel } from '@/components/room/RoomPreviewPanel';
import { CreateRoomModal } from '@/components/room/CreateRoomModal';
import { MOCK_ROOM_PREVIEWS, MOCK_ROOMS } from '@/lib/mock/rooms.mock';
import { RoomCreateInput, RoomPreview, RoomSummary } from '@/types/room';

export default function StudyRoomLobbyPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomSummary[]>(MOCK_ROOMS);
  const [roomPreviews, setRoomPreviews] = useState<Record<string, RoomPreview>>(MOCK_ROOM_PREVIEWS);
  const [selectedRoomId, setSelectedRoomId] = useState(MOCK_ROOMS[0].id);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const preview = roomPreviews[selectedRoomId];

  const handleCreateRoom = (input: RoomCreateInput) => {
    const id = `room-${Date.now()}`;

    const newRoom: RoomSummary = {
      id,
      name: input.name,
      category: input.visibility === '비공개' ? '비공개' : '공개',
      participantCount: 1,
      isJoined: true,
    };

    const newPreview: RoomPreview = {
      id,
      name: input.name,
      description: input.description || '함께 공부할 사람들을 위한 스터디룸',
      status: '진행 중',
      entryMethod: input.visibility === '비공개' ? '비밀번호 필요' : '누구나 입장 가능',
      cameraRequirement: input.cameraRequired ? '필수 켜짐' : '선택',
      maxParticipants: Number.parseInt(input.maxParticipants, 10) || 8,
      previewParticipants: [
        { id: 'self', nickname: '민수' },
        ...input.invitedFriends.map((nickname, i) => ({ id: `invited-${i}`, nickname })),
      ],
    };

    setRooms((prev) => [newRoom, ...prev]);
    setRoomPreviews((prev) => ({ ...prev, [id]: newPreview }));
    setSelectedRoomId(id);
    setIsCreateModalOpen(false);
  };

  return (
    <div className="flex">
      <Header />

      <RoomSidebar
        rooms={rooms}
        selectedRoomId={selectedRoomId}
        onSelectRoom={setSelectedRoomId}
        onCreateRoom={() => setIsCreateModalOpen(true)}
      />

      {preview && (
        <RoomPreviewPanel
          preview={preview}
          onBack={() => router.push('/dashboard')}
          onJoin={() => router.push(`/study-room/${preview.id}`)}
        />
      )}

      {isCreateModalOpen && (
        <CreateRoomModal onClose={() => setIsCreateModalOpen(false)} onCreate={handleCreateRoom} />
      )}
    </div>
  );
}
