// 스터디룸 로비 좌측 패널 — 룸 검색 + 참여 중인 룸 / 공개 룸 목록

'use client';
import { useState } from 'react';
import { RoomSummary } from '@/types/room';
import { RoomIconDisplay } from './RoomIconDisplay';

interface Props {
  rooms: RoomSummary[];
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
  onCreateRoom: () => void;
}

export function RoomSidebar({ rooms, selectedRoomId, onSelectRoom, onCreateRoom }: Props) {
  const [query, setQuery] = useState('');

  const filtered = rooms.filter(
    (room) => room.name.includes(query) || room.category.includes(query)
  );
  const joinedRooms = filtered.filter((room) => room.isJoined);
  const publicRooms = filtered.filter((room) => !room.isJoined);

  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-gray-100 p-4 dark:border-gray-800">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold dark:text-gray-100">스터디룸</h2>
        <button
          onClick={onCreateRoom}
          aria-label="룸 만들기"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600"
        >
          +
        </button>
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="룸 검색..."
        className="mb-4 rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      />

      <div className="flex-1 overflow-y-auto">
        {joinedRooms.length > 0 && (
          <div className="mb-4">
            <p className="mb-2 text-xs font-medium text-gray-400">참여 중인 룸</p>
            <div className="flex flex-col gap-1">
              {joinedRooms.map((room) => (
                <RoomRow
                  key={room.id}
                  room={room}
                  isSelected={room.id === selectedRoomId}
                  onClick={() => onSelectRoom(room.id)}
                />
              ))}
            </div>
          </div>
        )}

        {publicRooms.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium text-gray-400">공개 룸</p>
            <div className="flex flex-col gap-1">
              {publicRooms.map((room) => (
                <RoomRow
                  key={room.id}
                  room={room}
                  isSelected={room.id === selectedRoomId}
                  onClick={() => onSelectRoom(room.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

interface RoomRowProps {
  room: RoomSummary;
  isSelected: boolean;
  onClick: () => void;
}

function RoomRow({ room, isSelected, onClick }: RoomRowProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${
        isSelected
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
          : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
      }`}
    >
      <span className="flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md" aria-hidden>
          <RoomIconDisplay icon={room.icon} />
        </span>
        <span>
          <span className="block font-medium">{room.name}</span>
          <span className="block text-xs text-gray-400">{room.category}</span>
        </span>
      </span>
      <span className="text-xs text-gray-400">{room.participantCount}</span>
    </button>
  );
}
