// 알람 설정·알림 권한을 읽는 훅 — 다른 탭이나 설정 화면에서 바꾸면 바로 반영

import { useSyncExternalStore } from 'react';
import { AlarmSetting, getAlarmPermission, isAlarmOn, subscribeAlarmSettings } from '@/lib/utils/alarm';

export function useAlarmSetting(id: AlarmSetting): boolean {
  return useSyncExternalStore(subscribeAlarmSettings, () => isAlarmOn(id), () => true);
}

export function useAlarmPermission() {
  return useSyncExternalStore(subscribeAlarmSettings, getAlarmPermission, () => 'default' as const);
}
