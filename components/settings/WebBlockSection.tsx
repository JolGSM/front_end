// 세션 중 접속을 차단할 사이트 목록 관리 카드 — block-service(/block-rules)에 연동
// 상단 토글은 모든 규칙의 is_active를 한꺼번에 바꾸고, 각 항목은 개별 등록/삭제됨

'use client';
import { KeyboardEvent, useEffect, useState } from 'react';
import { SettingsSection } from './SettingsSection';
import { ToggleSwitch } from './ToggleSwitch';
import { BlockExtensionGuide } from './BlockExtensionGuide';
import { BlockRule, createBlockRule, deleteBlockRule, fetchBlockRules, updateBlockRule } from '@/lib/api/blockRules';

export function WebBlockSection() {
  const [rules, setRules] = useState<BlockRule[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBlockRules()
      .then(setRules)
      .catch(() => setError('차단 목록을 불러오지 못했습니다'));
  }, []);

  // 차단 목록이 비어 있으면 켤 대상이 없으므로 꺼짐으로 표시
  const enabled = rules.some((r) => r.isActive);

  const handleToggleAll = async (next: boolean) => {
    if (rules.length === 0) {
      setError(next ? '먼저 아래에 차단할 사이트를 추가해 주세요' : null);
      return;
    }
    const targets = rules.filter((r) => r.isActive !== next);
    const results = await Promise.allSettled(targets.map((r) => updateBlockRule(r.id, { isActive: next })));
    const updated = new Map(
      results.flatMap((r) => (r.status === 'fulfilled' ? [[r.value.id, r.value] as const] : []))
    );
    setRules((prev) => prev.map((r) => updated.get(r.id) ?? r));
    setError(updated.size < targets.length ? '일부 항목의 상태를 바꾸지 못했습니다' : null);
  };

  const handleAdd = async () => {
    const url = urlInput.trim();
    if (!url || rules.some((r) => r.urlPattern === url)) return;
    try {
      const created = await createBlockRule(url);
      setRules((prev) => [...prev, created]);
      setUrlInput('');
      setError(null);
    } catch {
      setError('차단 URL을 추가하지 못했습니다');
    }
  };

  const handleRemove = async (rule: BlockRule) => {
    try {
      await deleteBlockRule(rule.id);
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      setError(null);
    } catch {
      setError('차단 URL을 삭제하지 못했습니다');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    void handleAdd();
  };

  return (
    <SettingsSection
      title="웹 차단"
      description="세션 중 접속을 차단할 사이트를 관리합니다"
      headerAction={<ToggleSwitch checked={enabled} onChange={handleToggleAll} label="웹 차단 사용" />}
    >
      <div className="flex flex-col gap-2">
        {rules.length === 0 && (
          <p className="text-sm text-gray-400">차단할 사이트가 없어요. 사이트를 추가하면 세션 중에 차단돼요.</p>
        )}
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
          >
            <span
              className={`min-w-0 break-words [overflow-wrap:anywhere] ${rule.isActive ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400 line-through'}`}
            >
              {rule.urlPattern}
            </span>
            <button
              type="button"
              onClick={() => void handleRemove(rule)}
              aria-label={`${rule.urlPattern} 차단 해제`}
              className="min-h-11 shrink-0 px-2 text-xs text-gray-400 hover:text-red-500"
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
            placeholder="차단할 URL 입력 (예: youtube.com)"
            aria-label="차단할 사이트 주소"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
          <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={!urlInput.trim()}
            className="min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            추가
          </button>
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
      <BlockExtensionGuide />
    </SettingsSection>
  );
}
