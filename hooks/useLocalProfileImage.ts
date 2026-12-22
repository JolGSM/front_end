// 내 프로필 사진 — 이 브라우저(localStorage)에만 저장
// ⚠️ 백엔드에 이미지 업로드 API가 없고 PATCH /users/me의 profile_image_url은 http(s) 주소만 받아서,
//    파일로 고른 사진은 서버에 못 보냄 → 다른 기기·친구 화면에는 안 보임. 업로드 API가 생기면 서버 저장으로 교체할 것
// 같은 탭의 다른 화면(설정 ↔ 프로필)과 다른 탭에도 바로 반영되도록 useSyncExternalStore로 구독

import { useCallback, useSyncExternalStore } from 'react';

const KEY_PREFIX = 'jolgsm_profile_image:';
const CHANGE_EVENT = 'jolgsm-profile-image-change';
const SIZE = 256; // 저장할 정사각형 크기(px) — 아바타 용도라 작게 줄여 저장 용량을 아낌
export const MAX_PROFILE_IMAGE_BYTES = 10 * 1024 * 1024;

function read(userId: string): string | null {
  try {
    return localStorage.getItem(KEY_PREFIX + userId);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// 고른 이미지를 가운데 기준 정사각형으로 잘라 256px JPEG data URL로 변환
async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#fff'; // 투명 PNG가 JPEG로 바뀌며 검게 되지 않도록 흰 배경을 먼저 깔기
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

export function useLocalProfileImage(userId: string) {
  const image = useSyncExternalStore(
    subscribe,
    () => (userId ? read(userId) : null),
    () => null
  );

  // 실패 시 사용자에게 보여줄 문구를 던짐
  const setImage = useCallback(
    async (file: File) => {
      if (!userId) throw new Error('프로필 정보를 불러온 뒤 다시 시도해주세요');
      if (!file.type.startsWith('image/')) throw new Error('이미지 파일만 선택할 수 있습니다');
      if (file.size > MAX_PROFILE_IMAGE_BYTES) throw new Error('10MB 이하의 이미지를 선택해주세요');
      let dataUrl: string;
      try {
        dataUrl = await toAvatarDataUrl(file);
      } catch {
        throw new Error('이미지를 읽지 못했습니다. 다른 파일을 선택해주세요');
      }
      try {
        localStorage.setItem(KEY_PREFIX + userId, dataUrl);
      } catch {
        throw new Error('브라우저 저장 공간이 부족해 사진을 저장하지 못했습니다');
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );

  const clearImage = useCallback(() => {
    try {
      localStorage.removeItem(KEY_PREFIX + userId);
    } catch {}
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [userId]);

  return { image, setImage, clearImage };
}
