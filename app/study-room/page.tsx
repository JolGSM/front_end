/*스터디룸 로비: 참여 중인 룸 / 공개 룸 목록 + 선택한 룸 미리보기*/
// "룸 입장하기"를 눌러야 실제 카메라+채팅 화면(/study-room/[roomId])으로 이동함
// room-service(/rooms)에 실제로 연동됨 — ⚠️ 응답 필드명은 문서에 없어 추정치라, 호출 실패 시(백엔드 미연결 등)
// 화면이 비지 않도록 lib/mock/rooms.mock.ts 값으로 조용히 대체함

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { RoomSidebar } from '@/components/room/RoomSidebar';
import { RoomPreviewPanel } from '@/components/room/RoomPreviewPanel';
import { CreateRoomModal } from '@/components/room/CreateRoomModal';
import { RoomPasswordModal } from '@/components/room/RoomPasswordModal';
import { MOCK_ROOM_PASSWORDS, MOCK_ROOM_PREVIEWS, MOCK_ROOMS, setRoomIconOverride } from '@/lib/mock/rooms.mock';
import { RoomCreateInput, RoomPreview, RoomSummary } from '@/types/room';
import { createRoom, fetchRoom, fetchRooms, joinRoom } from '@/lib/api/rooms';
import { fetchFriends } from '@/lib/api/friends';
import { ApiError } from '@/types/api';

export default function StudyRoomLobbyPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomSummary[]>(MOCK_ROOMS);
  const [roomPreviews, setRoomPreviews] = useState<Record<string, RoomPreview>>(MOCK_ROOM_PREVIEWS);
  const [selectedRoomId, setSelectedRoomId] = useState(MOCK_ROOMS[0].id);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [friendNicknames, setFriendNicknames] = useState<string[]>([]);
  const [passwordModalPreview, setPasswordModalPreview] = useState<RoomPreview | null>(null);

  useEffect(() => {
    fetchRooms()
      .then((real) => {
        if (real.length === 0) return;
        setRooms(real);
        setSelectedRoomId(real[0].id);
      })
      .catch(() => {});
    fetchFriends()
      .then((friends) => setFriendNicknames(friends.map((f) => f.nickname)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (roomPreviews[selectedRoomId]) return; // 목업/이미 불러온 프리뷰는 다시 안 부름
    fetchRoom(selectedRoomId)
      .then((preview) => setRoomPreviews((prev) => ({ ...prev, [selectedRoomId]: preview })))
      .catch(() => {});
  }, [selectedRoomId, roomPreviews]);

  const preview = roomPreviews[selectedRoomId];

  const handleCreateRoom = async (input: RoomCreateInput) => {
    try {
      const created = await createRoom(input);
      // ⚠️ icon은 백엔드에 저장되는 필드가 아니라 응답(created.icon)이 항상 기본값이라, 방금 입력한 input.icon으로 덮어씀
      setRooms((prev) => [
        {
          id: created.id,
          name: created.name,
          icon: input.icon,
          category: input.visibility,
          participantCount: 1,
          isJoined: true,
          isPrivate: input.visibility === '비공개',
        },
        ...prev,
      ]);
      setRoomPreviews((prev) => ({ ...prev, [created.id]: { ...created, icon: input.icon } }));
      setRoomIconOverride(created.id, input.icon);
      setSelectedRoomId(created.id);
    } catch {
      // ⚠️ 백엔드 미연결 시 로컬 목업으로라도 생성 흐름을 이어가기 위한 폴백
      const id = `room-${Date.now()}`;
      setRoomIconOverride(id, input.icon);
      const newRoom: RoomSummary = {
        id,
        name: input.name,
        icon: input.icon,
        category: input.visibility === '비공개' ? '비공개' : '공개',
        participantCount: 1,
        isJoined: true,
        isPrivate: input.visibility === '비공개',
      };
      const newPreview: RoomPreview = {
        id,
        name: input.name,
        icon: input.icon,
        description: input.description || '함께 공부할 사람들을 위한 스터디룸',
        status: '진행 중',
        entryMethod: input.visibility === '비공개' ? '비밀번호 필요' : '누구나 입장 가능',
        cameraRequirement: input.cameraRequired ? '필수 켜짐' : '선택',
        maxParticipants: Number.parseInt(input.maxParticipants, 10) || 8,
        previewParticipants: [
          { id: 'self', nickname: '나' },
          ...input.invitedFriends.map((nickname, i) => ({ id: `invited-${i}`, nickname })),
        ],
      };
      setRooms((prev) => [newRoom, ...prev]);
      setRoomPreviews((prev) => ({ ...prev, [id]: newPreview }));
      setSelectedRoomId(id);
    }
    setIsCreateModalOpen(false);
  };

  const handleJoinRoom = (target: RoomPreview) => {
    if (target.entryMethod === '비밀번호 필요') {
      setPasswordModalPreview(target);
      return;
    }
    router.push(`/study-room/${target.id}`);
  };

  const handlePasswordSubmit = async (password: string): Promise<boolean> => {
    const target = passwordModalPreview;
    if (!target) return false;
    try {
      await joinRoom(target.id, password);
    } catch (err) {
      if (err instanceof ApiError) return false; // 백엔드가 명시적으로 거절 — 비밀번호 오류
      // ⚠️ 백엔드 미연결 시 목업 비밀번호로라도 입장 흐름을 이어가기 위한 폴백
      if (MOCK_ROOM_PASSWORDS[target.id] !== password) return false;
    }
    router.push(`/study-room/${target.id}`);
    return true;
  };

  return (
    <>
      <div className="overflow-x-auto">
        <div className="flex min-w-[55rem]">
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
              onJoin={() => handleJoinRoom(preview)}
            />
          )}
        </div>
      </div>

      {isCreateModalOpen && (
        <CreateRoomModal
          friendPool={friendNicknames}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreateRoom}
        />
      )}

      {passwordModalPreview && (
        <RoomPasswordModal
          roomName={passwordModalPreview.name}
          onClose={() => setPasswordModalPreview(null)}
          onSubmit={handlePasswordSubmit}
        />
      )}
    </>
  );
}
