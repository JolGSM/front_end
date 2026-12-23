// 검색 결과 카드 — 친구 요청 보내기

import { Avatar } from '@/components/common/Avatar';
import { FriendSearchResult } from '@/types/friends';

interface Props {
  result: FriendSearchResult;
  isRequested: boolean;
  onRequest: () => void;
}

export function FriendSearchResultCard({ result, isRequested, onRequest }: Props) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-gray-100 p-4 dark:bg-gray-800/60">
      <div className="flex items-center gap-3">
        <Avatar name={result.nickname} imageUrl={result.profileImageUrl} />
        <div>
          <p className="font-semibold dark:text-gray-100">{result.nickname}</p>
          {result.isFriend && <p className="text-sm text-gray-400">이미 친구</p>}
        </div>
      </div>

      <button
        onClick={onRequest}
        disabled={isRequested}
        className="min-h-11 rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:cursor-default disabled:bg-gray-200 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
      >
        {result.isFriend ? '친구' : isRequested ? '요청됨' : '친구 요청'}
      </button>
    </div>
  );
}
