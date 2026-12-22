// 로비에서 (비밀번호로) 받은 입장 토큰을 방 화면으로 넘기기 위한 임시 저장소
// 비공개 방은 방 화면이 비밀번호 없이 토큰을 다시 요청하면 거절되므로, 로비에서 받은 걸 그대로 쓴다.
// 새로고침해도 쓰도록 읽을 때 지우지 않고, 오래된 토큰은 쓰지 않는다.
import type { JoinInfo } from '@/lib/api/rooms';

const MAX_AGE_MS = 10 * 60 * 1000;
const key = (roomId: string) => `jolgsm_join_info_${roomId}`;

export function saveJoinInfo(roomId: string, info: JoinInfo | null): void {
  if (!info) return;
  try {
    sessionStorage.setItem(key(roomId), JSON.stringify({ info, savedAt: Date.now() }));
  } catch {}
}

export function getJoinInfo(roomId: string): JoinInfo | null {
  try {
    const raw = sessionStorage.getItem(key(roomId));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { info: JoinInfo; savedAt: number };
    if (Date.now() - saved.savedAt > MAX_AGE_MS) {
      sessionStorage.removeItem(key(roomId));
      return null;
    }
    return saved.info;
  } catch {
    return null;
  }
}
