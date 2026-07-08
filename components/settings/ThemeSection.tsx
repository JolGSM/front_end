// 다크/화이트 모드 카드 — 실제로 <html>에 dark 클래스를 토글하는 useTheme 훅과 연결됨

'use client';
import { useTheme } from '@/app/theme-provider';
import { SettingsSection } from './SettingsSection';
import { SettingToggleRow } from './SettingToggleRow';

export function ThemeSection() {
  const { theme, toggleTheme } = useTheme();

  return (
    <SettingsSection title="다크/화이트 모드">
      <SettingToggleRow
        label="다크 모드"
        description="화면을 어둡게 표시합니다"
        checked={theme === 'dark'}
        onChange={toggleTheme}
      />
    </SettingsSection>
  );
}
