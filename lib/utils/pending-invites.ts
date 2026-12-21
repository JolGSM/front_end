// 방을 만들 때 고른 친구 초대를 "방에 WebSocket으로 접속한 뒤" 보내기 위한 임시 저장소
// 백엔드(room_service.create_invite)가 WS 참가자 목록에 있는 사용자만 초대를 보낼 수 있게 막기 때문
const key = (roomId: string) => `jolgsm_pending_invites_${roomId}`;

export function savePendingInvites(roomId: string, friendUserIds: string[]): void {
  if (friendUserIds.length === 0) return;
  try {
    sessionStorage.setItem(key(roomId), JSON.stringify(friendUserIds));
  } catch {}
}

export function takePendingInvites(roomId: string): string[] {
  try {
    const raw = sessionStorage.getItem(key(roomId));
    sessionStorage.removeItem(key(roomId));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
