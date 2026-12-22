// 내 친구 카드 — 닉네임 + 상태 메시지 + 삭제 버튼

import { Friend } from '@/types/profile';

interface Props {
  friend: Friend;
  isRemoving: boolean;
  onRemove: () => void;
}

export function FriendCard({ friend, isRemoving, onRemove }: Props) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
          {friend.nickname.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold dark:text-gray-100">{friend.nickname}</p>
          {friend.statusMessage && <p className="truncate text-sm text-gray-400">{friend.statusMessage}</p>}
        </div>
      </div>

      <button
        onClick={onRemove}
        disabled={isRemoving}
        className="min-h-11 shrink-0 rounded-full bg-gray-100 px-4 py-1.5 text-sm font-medium text-red-500 hover:bg-red-50 disabled:opacity-50 dark:bg-gray-700 dark:text-red-400 dark:hover:bg-red-500/10"
      >
        {isRemoving ? '삭제 중…' : '삭제'}
      </button>
    </div>
  );
}
