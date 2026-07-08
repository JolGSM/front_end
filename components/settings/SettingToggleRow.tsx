// "라벨 + 설명 + 토글" 한 줄 (CV 감지 설정, 알림, 다크 모드 등에서 재사용)

import { ToggleSwitch } from './ToggleSwitch';

interface Props {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SettingToggleRow({ label, description, checked, onChange }: Props) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{label}</p>
        {description && <p className="text-xs text-gray-400">{description}</p>}
      </div>
      <ToggleSwitch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
