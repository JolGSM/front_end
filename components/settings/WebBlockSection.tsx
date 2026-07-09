// 세션 중 접속을 차단할 사이트 목록 관리 카드
// ⚠️ 백엔드에 저장하는 API가 없어 CV 감지 설정과 동일하게 로컬 상태로만 동작

'use client';
import { KeyboardEvent, useState } from 'react';
import { SettingsSection } from './SettingsSection';
import { ToggleSwitch } from './ToggleSwitch';

export function WebBlockSection() {
  const [enabled, setEnabled] = useState(true);
  const [blockedUrls, setBlockedUrls] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');

  const handleAdd = () => {
    const url = urlInput.trim();
    if (!url || blockedUrls.includes(url)) return;
    setBlockedUrls((prev) => [...prev, url]);
    setUrlInput('');
  };

  const handleRemove = (url: string) => {
    setBlockedUrls((prev) => prev.filter((u) => u !== url));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    handleAdd();
  };

  return (
    <SettingsSection
      title="웹 차단"
      description="세션 중 접속을 차단할 사이트를 관리합니다"
      headerAction={<ToggleSwitch checked={enabled} onChange={setEnabled} label="웹 차단 사용" />}
    >
      <div className="flex flex-col gap-2">
        {blockedUrls.map((url) => (
          <div
            key={url}
            className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
          >
            <span className="text-gray-700 dark:text-gray-300">{url}</span>
            <button
              type="button"
              onClick={() => handleRemove(url)}
              className="text-xs text-gray-400 hover:text-red-500"
            >
              삭제
            </button>
          </div>
        ))}

        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="차단할 URL 입력"
            className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!urlInput.trim()}
            className="rounded-xl bg-emerald-500 px-4 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            추가
          </button>
        </div>
      </div>
    </SettingsSection>
  );
}
