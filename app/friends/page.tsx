/*친구 찾기: 닉네임 검색 + 받은 친구 요청 수락·거절*/
// user-service(/users/search, /friends/*)에 실제로 연동됨 (⚠️ 요청/응답 필드명은 문서에 명시가 없어 추정치)

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { FriendSearchResultCard } from '@/components/friends/FriendSearchResultCard';
import { FriendRequestCard } from '@/components/friends/FriendRequestCard';
import { FriendRequest } from '@/types/friends';
import { searchUsersByNickname, UserSearchResult } from '@/lib/api/users';
import { acceptFriendRequest, fetchReceivedFriendRequests, rejectFriendRequest, sendFriendRequest } from '@/lib/api/friends';

export default function FriendsPage() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [requestsError, setRequestsError] = useState(false);

  useEffect(() => {
    fetchReceivedFriendRequests()
      .then(setReceivedRequests)
      .catch(() => setRequestsError(true));
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchUsersByNickname(query).then(setSearchResults).catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleRequest = async (id: string) => {
    setRequestedIds((prev) => [...prev, id]);
    try {
      await sendFriendRequest(id);
    } catch {
      setRequestedIds((prev) => prev.filter((requestedId) => requestedId !== id));
    }
  };

  const handleAccept = async (id: string) => {
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
    await acceptFriendRequest(id).catch(() => {});
  };

  const handleReject = async (id: string) => {
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
    await rejectFriendRequest(id).catch(() => {});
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
            placeholder="친구이름으로 검색"
            className="mb-6 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />

          <div className="mb-6">
            <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">검색 결과</p>
            <div className="flex flex-col gap-2">
              {query.trim() === '' ? (
                <p className="text-sm text-gray-400">친구 이름을 입력해 친구를 찾아보세요.</p>
              ) : searchResults.length === 0 ? (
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

          {requestsError ? (
            <p className="text-sm text-gray-400">받은 친구 요청을 불러오지 못했습니다.</p>
          ) : (
            receivedRequests.length > 0 && (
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
            )
          )}
        </div>
      </main>
    </div>
  );
}
