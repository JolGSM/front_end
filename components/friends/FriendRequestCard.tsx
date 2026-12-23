// 받은 친구 요청 카드 — 거절/수락

import { Avatar } from '@/components/common/Avatar';
import { FriendRequest } from '@/types/friends';

interface Props {
  request: FriendRequest;
  onAccept: () => void;
  onReject: () => void;
}

export function FriendRequestCard({ request, onAccept, onReject }: Props) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-gray-100 p-4 dark:bg-gray-800/60">
      <div className="flex items-center gap-3">
        <Avatar name={request.nickname} imageUrl={request.profileImageUrl} />
        <div>
          <p className="font-semibold dark:text-gray-100">{request.nickname}</p>
          <p className="text-sm text-gray-400">{request.requestedAgoLabel}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onReject}
          className="min-h-11 rounded-full bg-gray-200 px-4 py-1.5 text-sm font-medium text-gray-500 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          거절
        </button>
        <button
          onClick={onAccept}
          className="min-h-11 rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600"
        >
          수락
        </button>
      </div>
    </div>
  );
}
