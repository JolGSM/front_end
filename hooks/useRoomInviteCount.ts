// 받은 스터디룸 초대 개수 — 메뉴의 "스터디룸" 옆 숫자 배지용
// fetchRoomInvites가 삭제·종료된 방의 초대는 빼고 돌려주므로 그 개수를 그대로 씀
// 15초마다(탭이 보일 때만) + 창으로 돌아올 때 다시 확인. 스터디룸 화면은 같은 키로 캐시를 갱신해 숫자를 바로 맞춤

import { useQuery } from '@tanstack/react-query';
import { fetchRoomInvites } from '@/lib/api/rooms';

export const ROOM_INVITES_QUERY_KEY = ['room-invites'] as const;

export function useRoomInviteCount(): number {
  const { data } = useQuery({
    queryKey: ROOM_INVITES_QUERY_KEY,
    queryFn: fetchRoomInvites,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
  });
  return data?.length ?? 0;
}
