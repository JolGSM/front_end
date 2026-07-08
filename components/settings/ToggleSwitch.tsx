// iOS 스타일 토글 스위치 (설정 페이지 전용 공통 컴포넌트)

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}

export function ToggleSwitch({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 overflow-hidden rounded-full border transition-colors ${
        checked
          ? 'border-emerald-500 bg-emerald-500'
          : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
