// 방금 만든 방의 아이콘(이모지/업로드 이미지)을 세션 동안 기억해두는 저장소.
// icon은 백엔드에 없는 프론트 전용 필드라 실제 API로 방을 만들어도 응답엔 안 실려있음 —
// 로비에서 방을 만들고 실제 룸 화면(다른 페이지, room-context.tsx)으로 들어가도 같은 아이콘을 보여주기 위한 보정.
// 새로고침하면 사라짐(모듈 메모리에만 저장)
const roomIconOverrides: Record<string, string> = {};

export function setRoomIconOverride(roomId: string, icon: string): void {
  roomIconOverrides[roomId] = icon;
}

export function getRoomIconOverride(roomId: string): string | undefined {
  return roomIconOverrides[roomId];
}
