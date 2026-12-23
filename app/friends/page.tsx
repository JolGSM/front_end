/*친구 찾기: 닉네임 검색 + 받은 친구 요청 수락·거절 + 내 친구 목록·삭제*/
// user-service(/users/search, /friends/requests*, /friends)에 연동됨

'use client';
import { useEffect, useState } from 'react';
import { Header } from '@/components/common/Header';
import { FriendSearchResultCard } from '@/components/friends/FriendSearchResultCard';
import { FriendRequestCard } from '@/components/friends/FriendRequestCard';
import { FriendCard } from '@/components/friends/FriendCard';
import { FriendRequest, FriendSearchResult } from '@/types/friends';
import { Friend } from '@/types/profile';
import { searchUsersByNickname } from '@/lib/api/users';
import { ApiError } from '@/types/api';
import {
  acceptFriendRequest,
  fetchFriends,
  fetchReceivedFriendRequests,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
} from '@/lib/api/friends';

export default function FriendsPage() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendSearchResult[]>([]);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [requestsError, setRequestsError] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsError, setFriendsError] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFriends = () =>
    fetchFriends()
      .then((list) => {
        setFriends(list);
        setFriendsError(false);
      })
      .catch(() => setFriendsError(true));

  useEffect(() => {
    fetchReceivedFriendRequests()
      .then(setReceivedRequests)
      .catch(() => setRequestsError(true));
    loadFriends();
  }, []);

  useEffect(() => {
    if (!query.trim()) return; // 검색어가 비면 화면에서 결과 목록 대신 안내 문구를 보여줌
    const timer = setTimeout(() => {
      searchUsersByNickname(query).then(setSearchResults).catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleRequest = async (id: string) => {
    setRequestedIds((prev) => [...prev, id]);
    try {
      await sendFriendRequest(id);
    } catch (err) {
      // 409 FRIEND_REQUEST_DUPLICATED는 이미 요청/친구 상태라 '요청됨' 표시 유지
      if (err instanceof ApiError && err.code === 'FRIEND_REQUEST_DUPLICATED') return;
      setRequestedIds((prev) => prev.filter((requestedId) => requestedId !== id));
      if (err instanceof ApiError && err.code === 'FRIEND_REQUEST_SELF') alert('자기 자신에게는 요청할 수 없습니다');
    }
  };

  const handleAccept = async (id: string) => {
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
    await acceptFriendRequest(id).catch(() => {});
    loadFriends();
  };

  const handleReject = async (id: string) => {
    setReceivedRequests((prev) => prev.filter((r) => r.id !== id));
    await rejectFriendRequest(id).catch(() => {});
  };

  // 친구 삭제는 양방향(상대 목록에서도 사라짐)이라 한 번 확인받고 지움
  const handleRemove = async (friend: Friend) => {
    if (!confirm(`${friend.nickname}님을 친구에서 삭제할까요?
상대방의 친구 목록에서도 사라집니다.`)) return;
    setRemovingId(friend.id);
    try {
      await removeFriend(friend.id);
      setFriends((prev) => prev.filter((f) => f.id !== friend.id));
    } catch (err) {
      // 이미 친구가 아니면(404) 목록에서만 지움
      if (err instanceof ApiError && err.status === 404) {
        setFriends((prev) => prev.filter((f) => f.id !== friend.id));
      } else {
        alert('친구를 삭제하지 못했습니다. 잠시 후 다시 시도해주세요');
      }
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-4 text-xl font-bold dark:text-gray-100">친구 찾기</h2>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="친구이름으로 검색"
            aria-label="친구 이름으로 검색"
            className="mb-6 min-h-11 w-full rounded-xl border border-gray-300 bg-gray-100 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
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
                    isRequested={result.isFriend || requestedIds.includes(result.id)}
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

          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">내 친구 ({friends.length})</p>
            <div className="flex flex-col gap-2">
              {friendsError ? (
                <p className="text-sm text-gray-400">친구 목록을 불러오지 못했습니다.</p>
              ) : friends.length === 0 ? (
                <p className="text-sm text-gray-400">아직 친구가 없습니다.</p>
              ) : (
                friends.map((friend) => (
                  <FriendCard
                    key={friend.id}
                    friend={friend}
                    isRemoving={removingId === friend.id}
                    onRemove={() => handleRemove(friend)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
