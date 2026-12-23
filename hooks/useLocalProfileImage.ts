// 내 프로필 사진 저장 — 서버 우선, 업로드 API가 아직 없으면 이 브라우저(localStorage)에 저장
// 1) 고른 사진을 256px 정사각형 JPEG로 줄임
// 2) POST /users/me/profile-image로 업로드 → 성공하면 서버 주소(profile_image_url)를 돌려주고 브라우저 저장본은 지움
//    → 친구·다른 기기에서도 보임
// 3) API가 없으면(404/405) 브라우저에만 저장 → 나한테만 보임 (image 값으로 표시)
// 같은 탭의 다른 화면(설정 ↔ 프로필)과 다른 탭에도 바로 반영되도록 useSyncExternalStore로 구독

import { useCallback, useSyncExternalStore } from 'react';
import { deleteProfileImage, ProfileImageUnsupportedError, uploadProfileImage } from '@/lib/api/profileImage';
import { forgetProfileImage } from './useProfileImages';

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

  const writeLocal = useCallback(
    (dataUrl: string | null) => {
      try {
        if (dataUrl) localStorage.setItem(KEY_PREFIX + userId, dataUrl);
        else localStorage.removeItem(KEY_PREFIX + userId);
      } catch {
        if (dataUrl) throw new Error('브라우저 저장 공간이 부족해 사진을 저장하지 못했습니다');
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );

  // 사진 저장. 서버에 저장되면 { serverUrl }을 돌려줌(호출한 화면이 표시 주소를 바꿈), 브라우저에만 저장되면 serverUrl = null
  // 실패 시 사용자에게 보여줄 문구를 던짐
  const setImage = useCallback(
    async (file: File): Promise<{ serverUrl: string | null }> => {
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
        const blob = await (await fetch(dataUrl)).blob();
        const serverUrl = await uploadProfileImage(blob);
        writeLocal(null); // 서버에 올라갔으면 브라우저 저장본은 필요 없음
        forgetProfileImage(userId); // 다른 화면이 예전 사진 주소를 기억하지 않게
        return { serverUrl };
      } catch (err) {
        if (!(err instanceof ProfileImageUnsupportedError)) throw new Error('사진을 서버에 저장하지 못했습니다. 잠시 후 다시 시도해주세요');
      }
      writeLocal(dataUrl);
      return { serverUrl: null };
    },
    [userId, writeLocal]
  );

  // 사진 삭제 — 서버 사진과 브라우저 저장본 모두 지움
  const clearImage = useCallback(async () => {
    try {
      await deleteProfileImage();
    } catch (err) {
      if (!(err instanceof ProfileImageUnsupportedError)) throw new Error('사진을 삭제하지 못했습니다. 잠시 후 다시 시도해주세요');
    }
    writeLocal(null);
    forgetProfileImage(userId);
  }, [userId, writeLocal]);

  return { image, setImage, clearImage };
}
