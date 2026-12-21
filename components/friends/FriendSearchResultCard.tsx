// 검색 결과 카드 — 친구 요청 보내기

import { FriendSearchResult } from '@/types/friends';

interface Props {
  result: FriendSearchResult;
  isRequested: boolean;
  onRequest: () => void;
}

export function FriendSearchResultCard({ result, isRequested, onRequest }: Props) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
          {result.nickname.slice(0, 1)}
        </span>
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
