// 설정 > CV 감지 토글(졸음/얼굴 이탈/머리 방향) 저장 — 백엔드에 저장 API가 없어 이 브라우저(localStorage)에 저장
// 새로고침해도 유지되고, 다른 탭에서 바꾸면 바로 반영됨 (useSyncExternalStore로 구독)

const KEY = 'jolgsm_cv_settings';
const CHANGE_EVENT = 'jolgsm-cv-settings-change';

export type CvSettingId = 'drowsy' | 'face-away' | 'head-pose';

// 서버 렌더와 첫 화면에서 쓰는 값 — 저장된 값이 없으면 모두 켜짐
const EMPTY = '{}';

export function getCvSettingsSnapshot(): string {
  try {
    return localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

export function getCvSettingsServerSnapshot(): string {
  return EMPTY;
}

export function subscribeCvSettings(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function parseCvSettings(snapshot: string): Partial<Record<CvSettingId, boolean>> {
  try {
    const parsed = JSON.parse(snapshot);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setCvSetting(id: CvSettingId, enabled: boolean): void {
  const next = { ...parseCvSettings(getCvSettingsSnapshot()), [id]: enabled };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
