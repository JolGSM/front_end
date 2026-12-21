/*스터디룸 로비: 참여 중인 룸 / 공개 룸 목록 + 선택한 룸 미리보기*/
// "룸 입장하기"를 눌러야 실제 카메라+채팅 화면(/study-room/[roomId])으로 이동함
// back_end/room-service: 목록 / 생성 / 입장 토큰 / 받은 초대. 초대 보내기는 방 접속 후 room-context에서

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { RoomSidebar } from '@/components/room/RoomSidebar';
import { RoomPreviewPanel } from '@/components/room/RoomPreviewPanel';
import { CreateRoomModal } from '@/components/room/CreateRoomModal';
import { RoomPasswordModal } from '@/components/room/RoomPasswordModal';
import { setRoomIconOverride } from '@/lib/utils/room-icon';
import { savePendingInvites } from '@/lib/utils/pending-invites';
import { RoomCreateInput, RoomInvite, RoomSummary } from '@/types/room';
import { Friend } from '@/types/profile';
import { ApiError } from '@/types/api';
import {
  createRoom,
  fetchRoomInvites,
  fetchRooms,
  joinErrorMessage,
  joinRoom,
  summaryToPreview,
} from '@/lib/api/rooms';
import { fetchFriends } from '@/lib/api/friends';

export default function StudyRoomLobbyPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [invites, setInvites] = useState<RoomInvite[]>([]);
  const [passwordModalRoom, setPasswordModalRoom] = useState<RoomSummary | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    fetchRooms()
      .then((list) => {
        setRooms(list);
        if (list.length > 0) setSelectedRoomId(list[0].id);
      })
      .catch(() => {});
    fetchFriends().then(setFriends).catch(() => {});
    fetchRoomInvites().then(setInvites).catch(() => {});
  }, []);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId);
  const preview = selectedRoom ? summaryToPreview(selectedRoom) : undefined;

  const handleCreateRoom = async (input: RoomCreateInput) => {
    let created: RoomSummary;
    try {
      created = await createRoom(input);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : '방을 만들지 못했습니다. 잠시 후 다시 시도해주세요.');
      return;
    }

    // icon은 백엔드에 저장되지 않는 프론트 전용 값 — 로컬 보정값으로 기억
    setRoomIconOverride(created.id, input.icon);
    const room: RoomSummary = { ...created, icon: input.icon, isJoined: true };
    setRooms((prev) => [room, ...prev]);
    setSelectedRoomId(room.id);
    setIsCreateModalOpen(false);

    // 초대는 WS로 방에 접속한 사람만 보낼 수 있어서(백엔드 제약) 방 화면에 들어간 뒤 room-context가 보냄
    savePendingInvites(
      room.id,
      input.invitedFriends
        .map((nickname) => friends.find((f) => f.nickname === nickname)?.id)
        .filter((id): id is string => !!id)
    );
    // 만든 사람이 바로 입장해야 방이 활성 상태로 유지됨
    await enterRoom(room, room.isPrivate ? input.password : undefined);
  };

  const enterRoom = async (room: RoomSummary | { id: string }, password?: string): Promise<boolean> => {
    try {
      await joinRoom(room.id, password);
    } catch (err) {
      setJoinError(joinErrorMessage(err instanceof ApiError ? err.code : undefined));
      return false;
    }
    setJoinError(null);
    router.push(`/study-room/${room.id}`);
    return true;
  };

  const handleJoinRoom = (room: RoomSummary) => {
    if (room.isPrivate) {
      setPasswordModalRoom(room);
      return;
    }
    void enterRoom(room);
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

          <div className="flex min-w-[22rem] flex-1 flex-col">
            {invites.length > 0 && (
              <div className="mx-8 mt-6 flex flex-col gap-2">
                {invites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm dark:bg-emerald-500/10"
                  >
                    <span className="text-emerald-800 dark:text-emerald-300">
                      <b>{invite.inviterNickname}</b>님이 <b>{invite.roomName}</b>에 초대했습니다
                    </span>
                    {/* 유효한 초대가 있으면 비공개 방도 비밀번호 없이 입장 가능 (room_service.join_room) */}
                    <button
                      onClick={() => void enterRoom({ id: invite.roomId })}
                      className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-600"
                    >
                      입장
                    </button>
                  </div>
                ))}
              </div>
            )}

            {joinError && <p className="mx-8 mt-4 text-sm text-red-500">{joinError}</p>}

            {preview && selectedRoom ? (
              <RoomPreviewPanel
                preview={preview}
                onBack={() => router.push('/dashboard')}
                onJoin={() => handleJoinRoom(selectedRoom)}
              />
            ) : (
              <p className="m-8 text-sm text-gray-400">열려 있는 스터디룸이 없습니다. 새 룸을 만들어보세요.</p>
            )}
          </div>
        </div>
      </div>

      {isCreateModalOpen && (
        <CreateRoomModal
          friendPool={friends.map((f) => f.nickname)}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreateRoom}
        />
      )}

      {passwordModalRoom && (
        <RoomPasswordModal
          roomName={passwordModalRoom.name}
          onClose={() => setPasswordModalRoom(null)}
          onSubmit={(password) => enterRoom(passwordModalRoom, password)}
        />
      )}
    </>
  );
}
