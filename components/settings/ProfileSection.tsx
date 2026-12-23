'use client';

// 프로필 카드 (아바타 + 이름/이메일) — 아바타를 누르면 이미지 파일을 골라 프로필 사진을 바꿈
// 사진은 서버에 저장(업로드 API가 없으면 이 브라우저에만) — hooks/useLocalProfileImage.ts 참고

import { ChangeEvent, useRef, useState } from 'react';
import { useLocalProfileImage } from '@/hooks/useLocalProfileImage';
import { resolveProfileImageUrl } from '@/lib/api/profileImage';

interface Props {
  userId: string;
  name: string;
  email: string;
  serverImageUrl?: string | null;
  onServerImageChange?: (url: string | null) => void; // 서버 사진이 바뀌면(업로드·삭제) 화면 상태를 바꿈
}

export function ProfileSection({ userId, name, email, serverImageUrl, onServerImageChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { image, setImage, clearImage } = useLocalProfileImage(userId);
  const [error, setError] = useState('');
  const shown = image ?? resolveProfileImageUrl(serverImageUrl);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 골라도 change가 일어나게
    if (!file) return;
    setError('');
    try {
      const { serverUrl } = await setImage(file);
      if (serverUrl) onServerImageChange?.(serverUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : '사진을 바꾸지 못했습니다');
    }
  };

  const handleClear = async () => {
    setError('');
    try {
      await clearImage();
      onServerImageChange?.(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '사진을 삭제하지 못했습니다');
    }
  };

  return (
    <section className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={!userId}
          aria-label="프로필 사진 변경"
          title="프로필 사진 변경"
          className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-gray-300 font-medium text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-default dark:bg-gray-600 dark:text-gray-200"
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL/외부 주소라 next/image 최적화 대상이 아님
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-lg">{name.slice(0, 1)}</span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            변경
          </span>
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-gray-900 dark:text-gray-100">{name}</p>
          {email && <p className="truncate text-sm text-gray-400">{email}</p>}
          <div className="mt-1 flex gap-3 text-sm">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={!userId}
              className="text-emerald-600 hover:underline disabled:opacity-50 dark:text-emerald-400"
            >
              사진 변경
            </button>
            {(image || serverImageUrl) && (
              <button type="button" onClick={handleClear} className="text-gray-400 hover:text-red-500 hover:underline">
                사진 삭제
              </button>
            )}
          </div>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      {image && (
        <p className="mt-3 text-xs text-gray-400">
          사진 업로드 기능이 준비되기 전까지는 이 브라우저에만 저장돼요. 친구나 다른 기기에서는 보이지 않아요.
        </p>
      )}
    </section>
  );
}
