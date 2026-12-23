/*스터디룸 로비: 참여 중인 룸 / 열려 있는 룸 목록 + 선택한 룸 미리보기*/
// "룸 입장하기"를 눌러야 실제 카메라+채팅 화면(/study-room/[roomId])으로 이동함
// back_end/room-service: 목록 / 생성 / 입장 토큰 / 받은 초대. 초대 보내기는 방 접속 후 room-context에서

'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ROOM_INVITES_QUERY_KEY } from '@/hooks/useRoomInviteCount';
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
  deleteRoom,
  deleteRoomErrorMessage,
  fetchRoomInvites,
  isRoomGoneError,
  fetchRooms,
  joinErrorMessage,
  joinRoom,
  summaryToPreview,
} from '@/lib/api/rooms';
import { saveJoinInfo } from '@/lib/utils/pending-join';
import { fetchFriends } from '@/lib/api/friends';
import { fetchMyProfile } from '@/lib/api/users';

function StudyRoomLobby() {
  const router = useRouter();
  // 방장이 방을 삭제해서 룸 화면에서 쫓겨나 온 경우 (?notice=room-deleted)
  const searchParams = useSearchParams();
  const [notice, setNotice] = useState<string | null>(
    searchParams.get('notice') === 'room-deleted'
      ? '방장이 스터디룸을 삭제해서 방에서 나왔습니다.'
      : searchParams.get('notice') === 'room-not-found'
        ? '없거나 이미 종료된 스터디룸이에요.'
        : null
  );
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [invites, setInvites] = useState<RoomInvite[]>(NO_INVITES_YET);
  const queryClient = useQueryClient();
  // 초대 목록이 바뀌면 메뉴의 "스터디룸" 초대 숫자(같은 쿼리 캐시)도 바로 맞춤 — 아직 안 불러온 초기값일 땐 건드리지 않음
  useEffect(() => {
    if (invites !== NO_INVITES_YET) queryClient.setQueryData(ROOM_INVITES_QUERY_KEY, invites);
  }, [invites, queryClient]);
  const [passwordModalRoom, setPasswordModalRoom] = useState<RoomSummary | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isNarrowDetail, setIsNarrowDetail] = useState(false);
  const [isRoomsLoading, setIsRoomsLoading] = useState(true);

  useEffect(() => {
    fetchRooms()
      .then((list) => {
        setRooms(list);
        if (list.length > 0) setSelectedRoomId(list[0].id);
      })
      .catch(() => {})
      .finally(() => setIsRoomsLoading(false));
    fetchFriends().then(setFriends).catch(() => {});
    fetchMyProfile()
      .then((profile) => setMyUserId(profile.id))
      .catch(() => {});
    fetchRoomInvites().then(setInvites).catch(() => {});
  }, []);

  // 화면을 보고 있는 동안 방이 삭제·종료되면 그 초대가 새로고침 없이 사라지도록 초대 목록을 주기적으로 다시 확인
  // (새로 받은 초대도 같이 나타남). 탭이 숨겨져 있을 땐 쉬고, 다시 보이면 바로 확인
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      fetchRoomInvites().then(setInvites).catch(() => {});
    };
    const timer = setInterval(refresh, INVITE_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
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
      saveJoinInfo(room.id, await joinRoom(room.id, password));
    } catch (err) {
      // 그사이 방이 삭제됐으면: 그 방의 초대·목록 항목을 바로 지우고 "삭제된 스터디룸" 안내
      if (isRoomGoneError(err)) {
        setInvites((prev) => prev.filter((i) => i.roomId !== room.id));
        setRooms((prev) => prev.filter((r) => r.id !== room.id));
        setJoinError(joinErrorMessage('ROOM_NOT_FOUND'));
        return false;
      }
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

  const invitesBlock = invites.length > 0 && (
    <div className="mx-4 mt-4 flex flex-col gap-2 lg:mx-8 lg:mt-6">
      {invites.map((invite) => (
        <div
          key={invite.id}
          className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm dark:bg-emerald-500/10"
        >
          <span className="text-emerald-800 dark:text-emerald-300">
            <b>{invite.inviterNickname}</b>님이 <b>{invite.roomName}</b>에 초대했습니다
          </span>
          {/* 유효한 초대가 있으면 비공개 방도 비밀번호 없이 입장 가능 (room_service.join_room) */}
          <button
            onClick={() => void enterRoom({ id: invite.roomId })}
            className="min-h-11 shrink-0 rounded-full bg-emerald-500 px-4 text-xs font-medium text-white hover:bg-emerald-600"
          >
            입장
          </button>
        </div>
      ))}
    </div>
  );

  // 방장만: 확인 후 삭제 → 목록에서 빼고 다음 방을 선택 (방 안에 있던 사람들은 백엔드가 room:deleted로 퇴장시킴)
  const handleDeleteRoom = async (room: RoomSummary) => {
    if (!confirm(`"${room.name}" 스터디룸을 삭제할까요?
방 안에 있는 사람들도 모두 나가게 되고, 되돌릴 수 없습니다.`)) return;
    setDeletingRoomId(room.id);
    try {
      await deleteRoom(room.id);
      setNotice(`"${room.name}" 스터디룸을 삭제했습니다.`);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      if (code !== 'ROOM_NOT_FOUND') {
        alert(deleteRoomErrorMessage(code));
        setDeletingRoomId(null);
        return;
      }
      setNotice(deleteRoomErrorMessage(code)); // 이미 없는 방이면 목록에서만 뺌
    }
    const remaining = rooms.filter((r) => r.id !== room.id);
    setRooms(remaining);
    setSelectedRoomId(remaining[0]?.id ?? '');
    setIsNarrowDetail(false);
    setDeletingRoomId(null);
  };

  // lg(1024px) 미만: 목록 → (방 선택) → 상세 한 화면씩 / 이상: 목록과 상세를 나란히
  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setIsNarrowDetail(true);
  };
  const handleBack = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) router.push('/dashboard');
    else setIsNarrowDetail(false);
  };

  return (
    <>
      <div className="flex flex-col md:flex-row">
        <Header />

        <div className={`${isNarrowDetail ? 'hidden' : 'flex'} min-w-0 flex-col lg:flex`}>
          <div className="lg:hidden">{invitesBlock}</div>
          <RoomSidebar
            rooms={rooms}
            isLoading={isRoomsLoading}
            selectedRoomId={selectedRoomId}
            onSelectRoom={handleSelectRoom}
            onCreateRoom={() => setIsCreateModalOpen(true)}
          />
        </div>

        <div className={`${isNarrowDetail ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col lg:flex`}>
          <div className="hidden lg:block">{invitesBlock}</div>

          {joinError && <p className="mx-4 mt-4 text-sm text-red-500 lg:mx-8">{joinError}</p>}
          {notice && (
            <div
              role="status"
              className="mx-4 mt-4 flex items-center justify-between gap-2 rounded-xl bg-gray-100 px-4 text-sm text-gray-600 lg:mx-8 dark:bg-gray-800/60 dark:text-gray-300"
            >
              <span className="py-3">{notice}</span>
              <button
                onClick={() => setNotice(null)}
                aria-label="알림 닫기"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          )}

          {preview && selectedRoom ? (
            <RoomPreviewPanel
              preview={preview}
              onBack={handleBack}
              onJoin={() => handleJoinRoom(selectedRoom)}
              onDelete={myUserId && selectedRoom.ownerId === myUserId ? () => void handleDeleteRoom(selectedRoom) : undefined}
              isDeleting={deletingRoomId === selectedRoom.id}
            />
          ) : (
            !isRoomsLoading && (
              <p className="m-8 text-sm text-gray-400">열려 있는 스터디룸이 없습니다. 새 룸을 만들어보세요.</p>
            )
          )}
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

// 쿼리(?notice=)를 읽으므로 Suspense로 감쌈
const NO_INVITES_YET: RoomInvite[] = [];
const INVITE_REFRESH_MS = 10_000;

export default function StudyRoomLobbyPage() {
  return (
    <Suspense>
      <StudyRoomLobby />
    </Suspense>
  );
}
