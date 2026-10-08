// 전체화면 모드에서 앱 공용 사이드바(Header) 대신 보여주는 음성 채널 스타일 패널
// ⚠️ 실제 음성 기능은 없음 — "음성 연결됨" 등은 화면 구성 요소일 뿐, 마이크/오디오 연동 전임
// 참가자 옆 점은 상태(집중/자리비움) 데이터가 없어서 "룸에 연결되어 있음"만 나타내는 단색 점임

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/common/Logo';
import { MAX_ROOM_PARTICIPANTS, Participant, RoomSummary } from '@/types/room';
import { MOCK_ROOMS, MOCK_ROOM_PASSWORDS } from '@/lib/mock/rooms.mock';
import { joinRoom } from '@/lib/api/rooms';
import { ApiError } from '@/types/api';
import { RoomPasswordModal } from './RoomPasswordModal';
import { RoomIconDisplay } from './RoomIconDisplay';

interface Props {
  roomId: string;
  roomTitle: string;
  roomIcon: string;
  participants: Participant[];
  selfNickname: string;
}

export function VoiceChannelSidebar({ roomId, roomTitle, roomIcon, participants, selfNickname }: Props) {
  const router = useRouter();
  const [passwordModalRoom, setPasswordModalRoom] = useState<RoomSummary | null>(null);
  const [fullRoomWarning, setFullRoomWarning] = useState<string | null>(null);
  const otherRooms = MOCK_ROOMS.filter((room) => room.id !== roomId);

  const handleChannelClick = (room: RoomSummary) => {
    if (room.participantCount >= MAX_ROOM_PARTICIPANTS) {
      setFullRoomWarning(`"${room.name}"은(는) 정원(${MAX_ROOM_PARTICIPANTS}명)이 가득 찼습니다`);
      return;
    }
    setFullRoomWarning(null);
    if (room.isPrivate) {
      setPasswordModalRoom(room);
      return;
    }
    router.push(`/study-room/${room.id}?focus=1`);
  };

  const handlePasswordSubmit = async (password: string): Promise<boolean> => {
    const target = passwordModalRoom;
    if (!target) return false;
    try {
      await joinRoom(target.id, password);
    } catch (err) {
      if (err instanceof ApiError) return false; // 백엔드가 명시적으로 거절 — 비밀번호 오류
      // ⚠️ 백엔드 미연결 시 목업 비밀번호로라도 입장 흐름을 이어가기 위한 폴백
      if (MOCK_ROOM_PASSWORDS[target.id] !== password) return false;
    }
    router.push(`/study-room/${target.id}?focus=1`);
    return true;
  };

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col justify-between border-r border-gray-100 bg-[#FCFCFC] px-4 py-6 dark:border-gray-800 dark:bg-gray-900">
      <div>
        <h1 className="mb-8 flex items-center gap-1.5 px-2">
          <Logo />
          <span className="text-xl font-bold text-emerald-500">스터디</span>
        </h1>

        <p className="mb-2 px-2 text-xs font-medium text-gray-400">음성 채널</p>
        <div className="mb-1 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md" aria-hidden>
            <RoomIconDisplay icon={roomIcon} />
          </span>
          {roomTitle}
        </div>
        <div className="mb-4 flex flex-col gap-0.5 pl-6">
          {participants.map((p) => (
            <div key={p.id} className="flex items-center gap-2 px-2 py-1 text-sm text-gray-600 dark:text-gray-300">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              {p.isSelf ? `${p.nickname || selfNickname || '나'} (나)` : p.nickname}
            </div>
          ))}
        </div>

        {otherRooms.length > 0 && (
          <>
            <p className="mb-2 px-2 text-xs font-medium text-gray-400">다른 채널</p>
            <div className="flex flex-col gap-1">
              {otherRooms.map((room) => {
                const isFull = room.participantCount >= MAX_ROOM_PARTICIPANTS;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleChannelClick(room)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                      isFull
                        ? 'text-gray-400 hover:bg-gray-50 dark:text-gray-500 dark:hover:bg-gray-800/60'
                        : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md" aria-hidden>
                      <RoomIconDisplay icon={room.icon} />
                    </span>
                    <span className="flex-1 truncate">{room.name}</span>
                    {isFull && <span className="shrink-0 text-[10px] text-red-400">가득 참</span>}
                  </button>
                );
              })}
            </div>
            {fullRoomWarning && <p className="mt-2 px-2 text-xs text-red-500">{fullRoomWarning}</p>}
          </>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-lg px-2 py-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
          {(selfNickname || '나').slice(0, 1)}
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{selfNickname || '나'}</p>
          <p className="text-xs text-emerald-500">음성 연결됨</p>
        </div>
        <button
          onClick={() => console.log('설정')}
          aria-label="설정"
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          ⚙️
        </button>
      </div>

      {passwordModalRoom && (
        <RoomPasswordModal
          roomName={passwordModalRoom.name}
          onClose={() => setPasswordModalRoom(null)}
          onSubmit={handlePasswordSubmit}
        />
      )}
    </aside>
  );
}
