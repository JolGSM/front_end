// 친구 목록 카드 — 일부만 보여주고 "전체보기"로 나머지 확인

import { Friend, FriendStatus } from '@/types/profile';

interface Props {
  friends: Friend[];
  totalCount: number;
  onViewAll: () => void;
}

const STATUS_DOT: Record<FriendStatus, string> = {
  online: 'bg-emerald-400',
  idle: 'bg-amber-400',
  offline: 'bg-gray-300 dark:bg-gray-600',
};

export function FriendsList({ friends, totalCount, onViewAll }: Props) {
  return (
    <div className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">친구 ({totalCount})</p>
        <button
          onClick={onViewAll}
          className="-my-3 min-h-11 px-2 text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
        >
          전체보기
        </button>
      </div>

      <div className="flex flex-wrap gap-6">
        {friends.map((friend) => (
          <div key={friend.id} className="flex flex-col items-center gap-1">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
              {friend.nickname.slice(0, 1)}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-gray-900 ${STATUS_DOT[friend.status]}`}
              />
            </span>
            <span className="text-sm text-gray-700 dark:text-gray-300">{friend.nickname}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
