// 전체화면 모드에서 앱 공용 사이드바(Header) 대신 보여주는 음성 채널 스타일 패널
// ⚠️ 실제 음성 기능은 없음 — "음성 연결됨" 등은 화면 구성 요소일 뿐, 마이크/오디오 연동 전임
// 참가자 옆 점은 상태(집중/자리비움) 데이터가 없어서 "룸에 연결되어 있음"만 나타내는 단색 점임

'use client';
import Link from 'next/link';
import { Logo } from '@/components/common/Logo';
import { Participant } from '@/types/room';
import { MOCK_ROOMS } from '@/lib/mock/rooms.mock';

interface Props {
  roomId: string;
  roomTitle: string;
  participants: Participant[];
  selfNickname: string;
}

export function VoiceChannelSidebar({ roomId, roomTitle, participants, selfNickname }: Props) {
  const otherRooms = MOCK_ROOMS.filter((room) => room.id !== roomId);

  return (
    <aside className="flex h-screen w-60 flex-col justify-between border-r border-gray-100 bg-[#FCFCFC] px-4 py-6 dark:border-gray-800 dark:bg-gray-900">
      <div>
        <h1 className="mb-8 flex items-center gap-1.5 px-2">
          <Logo />
          <span className="text-xl font-bold text-emerald-500">스터디</span>
        </h1>

        <p className="mb-2 px-2 text-xs font-medium text-gray-400">음성 채널</p>
        <div className="mb-1 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <span aria-hidden>🎙️</span>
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
              {otherRooms.map((room) => (
                <Link
                  key={room.id}
                  href={`/study-room/${room.id}?focus=1`}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <span aria-hidden>🎙️</span>
                  {room.name}
                </Link>
              ))}
            </div>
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
    </aside>
  );
}
