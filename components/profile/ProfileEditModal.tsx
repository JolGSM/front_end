// "프로필 편집" 모달 — 프로필 사진 / 닉네임 / 한 줄 소개 / 공개 범위 수정
// 사진은 고르면 미리보기만 바뀌고 "저장"을 눌러야 적용됨(취소하면 그대로). 서버에 저장(업로드 API가 없으면 이 브라우저에만) — hooks/useLocalProfileImage.ts 참고

'use client';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { ProfileEditInput, ProfileVisibility } from '@/types/profile';
import { MAX_PROFILE_IMAGE_BYTES, useLocalProfileImage } from '@/hooks/useLocalProfileImage';
import { resolveProfileImageUrl } from '@/lib/api/profileImage';

interface Props {
  userId: string;
  serverImageUrl?: string | null;
  onPhotoChange?: (serverUrl: string | null) => void; // 서버 사진이 바뀌면(업로드·삭제) 프로필 화면 상태를 바꿈
  initialNickname: string;
  initialBio: string;
  initialVisibility: ProfileVisibility;
  onClose: () => void;
  onSave: (input: ProfileEditInput) => void;
}

const VISIBILITIES: ProfileVisibility[] = ['전체 공개', '친구만', '비공개'];

export function ProfileEditModal({
  userId,
  serverImageUrl,
  onPhotoChange,
  initialNickname,
  initialBio,
  initialVisibility,
  onClose,
  onSave,
}: Props) {
  const [nickname, setNickname] = useState(initialNickname);
  const [bio, setBio] = useState(initialBio);
  const [visibility, setVisibility] = useState<ProfileVisibility>(initialVisibility);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { image: savedImage, setImage, clearImage } = useLocalProfileImage(userId);
  // 고른 사진(아직 저장 전) + 미리보기용 object URL
  const [pending, setPending] = useState<{ file: File; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // 미리보기 object URL은 바뀌거나 모달이 닫힐 때 해제
  useEffect(() => {
    if (!pending) return;
    return () => URL.revokeObjectURL(pending.url);
  }, [pending]);

  const shownImage = pending ? pending.url : removePhoto ? null : (savedImage ?? resolveProfileImageUrl(serverImageUrl));
  const canRemove = !!pending || (!removePhoto && !!(savedImage || serverImageUrl));

  const canSubmit = !!nickname.trim() && !isSaving;

  const handlePickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 골라도 change가 일어나게
    if (!file) return;
    if (!file.type.startsWith('image/')) return setPhotoError('이미지 파일만 선택할 수 있습니다');
    if (file.size > MAX_PROFILE_IMAGE_BYTES) return setPhotoError('10MB 이하의 이미지를 선택해주세요');
    setPhotoError('');
    setRemovePhoto(false);
    setPending({ file, url: URL.createObjectURL(file) });
  };

  const handleRemovePhoto = () => {
    setPending(null);
    setRemovePhoto(true);
    setPhotoError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setIsSaving(true);
    try {
      if (pending) {
        const { serverUrl } = await setImage(pending.file);
        if (serverUrl) onPhotoChange?.(serverUrl);
      } else if (removePhoto) {
        await clearImage();
        onPhotoChange?.(null);
      }
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : '사진을 바꾸지 못했습니다');
      setIsSaving(false);
      return;
    }
    setIsSaving(false);
    onSave({ nickname: nickname.trim(), bio: bio.trim(), visibility });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 dark:bg-gray-900">
        <div className="mb-5 flex items-start justify-between">
          <h3 className="text-lg font-bold dark:text-gray-100">프로필 편집</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-m-2 flex h-11 w-11 items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!userId}
                aria-label="프로필 사진 변경"
                className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gray-300 text-2xl font-bold text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-default dark:bg-gray-700 dark:text-gray-300"
              >
                {shownImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- object/data URL이라 next/image 최적화 대상이 아님
                  <img src={shownImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  nickname.slice(0, 1) || '?'
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                  변경
                </span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!userId}
                aria-hidden="true"
                tabIndex={-1}
                className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs text-white ring-2 ring-white hover:bg-emerald-600 dark:ring-gray-900"
              >
                📷
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePickPhoto} />
            </div>
            <div className="flex gap-3 text-sm">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!userId}
                className="text-emerald-600 hover:underline disabled:opacity-50 dark:text-emerald-400"
              >
                사진 변경
              </button>
              {canRemove && (
                <button type="button" onClick={handleRemovePhoto} className="text-gray-400 hover:text-red-500 hover:underline">
                  사진 삭제
                </button>
              )}
            </div>
            {photoError && <p className="text-sm text-red-500">{photoError}</p>}
            {savedImage && !pending && !removePhoto && (
              <p className="text-xs text-gray-400">업로드 기능이 준비되기 전까지는 이 브라우저에만 저장돼요</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">닉네임</label>
            <input aria-label="닉네임"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임을 입력하세요"
              autoFocus
              required
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">한 줄 소개</label>
            <input aria-label="한 줄 소개"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="예: 2026 수능 목표 D-150"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">프로필 공개 범위</label>
            <div className="flex gap-2">
              {VISIBILITIES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibility(v)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm ${
                    visibility === v
                      ? 'border-emerald-400 bg-emerald-50 font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {isSaving ? '저장 중…' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
