// 스터디룸 아이콘 이미지 업로드 — 박스를 누르면 파일 선택창이 뜨고, 고른 이미지를 그대로 미리보기로 보여줌
// ⚠️ 실제 서비스라면 파일을 서버에 업로드하고 URL만 저장해야 하지만, 업로드 API가 아직 없어서
// 지금은 브라우저에서 바로 data URL로 읽어 로컬 상태에만 들고 있음 (새로고침하면 사라짐)

'use client';
import { useRef } from 'react';
import { RoomIconDisplay } from './RoomIconDisplay';

interface Props {
  icon: string;
  onChange: (icon: string) => void;
}

const DEFAULT_ICON = '🎙️';
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB — data URL로 그대로 들고 있어서 너무 큰 파일은 막음

export function RoomIconPicker({ icon, onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasCustomImage = icon.startsWith('data:image');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 선택해도 onChange가 뜨도록 초기화
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 선택할 수 있어요.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      alert('2MB 이하의 이미지만 사용할 수 있어요.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        aria-label="룸 아이콘 이미지 업로드"
        className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-100 text-2xl hover:border-emerald-300 hover:bg-emerald-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-emerald-700 dark:hover:bg-emerald-500/10"
      >
        <RoomIconDisplay icon={icon} />
      </button>

      <input
        ref={fileInputRef}
        type="file"
        aria-label="방 아이콘 이미지 올리기"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {hasCustomImage ? (
        <button
          type="button"
          onClick={() => onChange(DEFAULT_ICON)}
          className="text-[11px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          제거
        </button>
      ) : (
        <span className="text-[11px] text-gray-400">이미지 업로드</span>
      )}
    </div>
  );
}
