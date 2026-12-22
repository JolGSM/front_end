// 설정 > 알림 — 켜고 끈 값은 이 브라우저에 저장됨 (lib/utils/alarm.ts)

'use client';
import { useAlarmPermission, useAlarmSetting } from '@/hooks/useAlarmSetting';
import { AlarmSetting, requestAlarmPermission, setAlarmOn } from '@/lib/utils/alarm';
import { SettingsSection } from './SettingsSection';
import { SettingToggleRow } from './SettingToggleRow';

const ITEMS: { id: AlarmSetting; label: string; description: string }[] = [
  { id: 'plan', label: '일정 알림', description: '시작 10분 전과 시작할 때' },
  { id: 'daily', label: '일일 종합 피드백 알림', description: '매일 밤 9시' },
  { id: 'social', label: '친구 요청·스터디룸 초대 알림', description: '' },
  { id: 'focus', label: '졸음·딴짓 경고음', description: '학습 세션에서 감지되면 소리로 알려줌' },
];

const PERMISSION_TEXT = {
  granted: '다른 창을 보고 있어도 알려드려요.',
  denied: '브라우저에서 알림이 차단되어 있어요. 주소창 왼쪽의 사이트 설정에서 알림을 허용해 주세요.',
  default: '다른 창을 보고 있을 때도 받으려면 브라우저 알림을 허용해 주세요.',
  unsupported: '이 브라우저는 알림을 지원하지 않아 JolGSM 화면 안에서만 알려드려요.',
};

function AlarmToggle({ id, label, description }: (typeof ITEMS)[number]) {
  const checked = useAlarmSetting(id);
  return (
    <SettingToggleRow
      label={label}
      description={description}
      checked={checked}
      onChange={(on) => {
        setAlarmOn(id, on);
        if (on) void requestAlarmPermission();
      }}
    />
  );
}

export function AlarmSection() {
  const permission = useAlarmPermission();
  return (
    <SettingsSection title="알림">
      <div className="flex flex-col divide-y divide-gray-100 dark:divide-gray-700">
        {ITEMS.map((item) => (
          <AlarmToggle key={item.id} {...item} />
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-400">{PERMISSION_TEXT[permission]} JolGSM 탭이 열려 있어야 알림이 와요.</p>
      {permission === 'default' && (
        <button
          onClick={() => void requestAlarmPermission()}
          className="mt-2 min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-medium text-white hover:bg-emerald-600"
        >
          브라우저 알림 허용
        </button>
      )}
    </SettingsSection>
  );
}
