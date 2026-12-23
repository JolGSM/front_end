// 프로필 사진 서버 저장 — user-service 업로드 API (백엔드 요청 중: POST/DELETE /users/me/profile-image)
// API가 아직 없으면(404/405) ProfileImageUnsupportedError를 던짐 → 호출하는 쪽이 이 브라우저에만 저장(hooks/useLocalProfileImage.ts)
// API가 생기면 프론트 수정 없이 서버 저장으로 바뀜

import { apiClient } from './client';
import { ApiError } from '@/types/api';

export class ProfileImageUnsupportedError extends Error {
  constructor() {
    super('프로필 사진 업로드 API가 아직 없습니다');
  }
}

const isUnsupported = (err: unknown) => err instanceof ApiError && (err.status === 404 || err.status === 405);

// 업로드 후 서버가 저장한 profile_image_url을 돌려줌
// 응답에 주소가 없으면(아직 API 형태가 다름 등) 서버 저장이 안 된 것으로 보고 Unsupported 처리 → 브라우저 저장으로 대체
export async function uploadProfileImage(image: Blob): Promise<string> {
  const form = new FormData();
  form.append('file', image, 'profile.jpg');
  let res: { profile_image_url?: unknown } | null;
  try {
    res = await apiClient<{ profile_image_url?: unknown } | null>('/users/me/profile-image', { method: 'POST', body: form });
  } catch (err) {
    if (isUnsupported(err)) throw new ProfileImageUnsupportedError();
    throw err;
  }
  const url = res?.profile_image_url;
  if (typeof url !== 'string' || !resolveProfileImageUrl(url)) throw new ProfileImageUnsupportedError();
  return url;
}

export async function deleteProfileImage(): Promise<void> {
  try {
    await apiClient('/users/me/profile-image', { method: 'DELETE' });
  } catch (err) {
    if (isUnsupported(err)) throw new ProfileImageUnsupportedError();
    throw err;
  }
}

// 화면에 쓸 이미지 주소 — http(s)·data:·blob:은 그대로, 서버 상대 경로(/...)는 /api/proxy를 거쳐 받음
export function resolveProfileImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^(https?:|data:image\/|blob:)/i.test(url)) return url;
  if (url.startsWith('/')) return url.startsWith('/api/') ? url : `/api/proxy${url}`;
  return null;
}
