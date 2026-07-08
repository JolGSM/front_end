/*친구 찾기: 닉네임/이메일 검색 + 받은 친구 요청 수락·거절*/
// ⚠️ 배포 시 백엔드(친구 검색/요청 API) 연동 전까지 lib/mock 값 + 로컬 상태로 동작

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { FriendSearchResultCard } from '@/components/friends/FriendSearchResultCard';
import { FriendRequestCard } from '@/components/friends/FriendRequestCard';
import { FriendRequest, FriendSearchResult } from '@/types/friends';

// ⚠️ 실제로 만들 때는 검색 API 호출로 교체 (지금은 고정 후보군 안에서만 필터링)
const MOCK_USER_POOL: FriendSearchResult[] = [
  { id: 'haeun', nickname: '하은', email: 'haeun@email.com' },
  { id: 'dohyun', nickname: '도현', email: 'dohyun@email.com' },
  { id: 'sua', nickname: '수아', email: 'sua@email.com' },
];

const INITIAL_RECEIVED_REQUESTS: FriendRequest[] = [
  { id: 'junyoung', nickname: '준영', requestedAgoLabel: '3시간 전 요청' },
  { id: 'yujin', nickname: '유진', requestedAgoLabel: '이제 요청' },
];

export default function FriendsPage() {
  const [query, setQuery] = useState('');
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [receivedRequests, setReceivedRequests] = useState(INITIAL_RECEIVED_REQUESTS);

  const searchResults = MOCK_USER_POOL.filter(
    (user) => user.nickname.includes(query) || user.email.includes(query)
  );

  const handleRequest = (id: string) => {
    setRequestedIds((prev) => [...prev, id]);
  };

  const handleAccept = (id: string) => {
    // ⚠️ 실제로 만들 때는 수락 API 호출 후 성공 시 목록에서 제거
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const handleReject = (id: string) => {
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="flex">
      <Header />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-4 text-xl font-bold dark:text-gray-100">친구 찾기</h2>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="닉네임 또는 이메일로 검색"
            className="mb-6 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />

          <div className="mb-6">
            <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">검색 결과</p>
            <div className="flex flex-col gap-2">
              {searchResults.length === 0 ? (
                <p className="text-sm text-gray-400">검색 결과가 없습니다.</p>
              ) : (
                searchResults.map((result) => (
                  <FriendSearchResultCard
                    key={result.id}
                    result={result}
                    isRequested={requestedIds.includes(result.id)}
                    onRequest={() => handleRequest(result.id)}
                  />
                ))
              )}
            </div>
          </div>

          {receivedRequests.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">
                받은 친구 요청 ({receivedRequests.length})
              </p>
              <div className="flex flex-col gap-2">
                {receivedRequests.map((request) => (
                  <FriendRequestCard
                    key={request.id}
                    request={request}
                    onAccept={() => handleAccept(request.id)}
                    onReject={() => handleReject(request.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
