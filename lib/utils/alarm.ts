// 알람 공통 기능: 설정 저장, 중복 방지, 소리, 알림 띄우기 (화면 표시는 components/common/AlarmCenter.tsx)
// 브라우저 안에서만 동작 — JolGSM 탭이 하나도 열려 있지 않으면 울리지 않음 (서버 푸시 없음)

export type AlarmSetting = 'plan' | 'daily' | 'social' | 'focus';

export interface Alarm {
  key: string; // 같은 key는 이 브라우저에서 한 번만 울림 (탭이 여러 개여도)
  title: string;
  body: string;
  href: string;
}

export const ALARM_EVENT = 'jolgsm-alarm';
const SETTING_EVENT = 'jolgsm-alarm-setting';
const SETTING_PREFIX = 'jolgsm_alarm_off:';
const SEEN_KEY = 'jolgsm_alarm_seen';
const SEEN_LIMIT = 300;

// ── 설정 (끈 것만 저장 — 기본값은 켜짐) ──
export function isAlarmOn(id: AlarmSetting): boolean {
  try {
    return localStorage.getItem(SETTING_PREFIX + id) === null;
  } catch {
    return true;
  }
}

export function setAlarmOn(id: AlarmSetting, on: boolean): void {
  try {
    if (on) localStorage.removeItem(SETTING_PREFIX + id);
    else localStorage.setItem(SETTING_PREFIX + id, '1');
  } catch {}
  window.dispatchEvent(new Event(SETTING_EVENT));
}

export function subscribeAlarmSettings(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(SETTING_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(SETTING_EVENT, onChange);
  };
}

// ── 중복 방지 ──
const seenInTab = new Set<string>();

// 처음 보는 key면 기록하고 true
function claim(key: string): boolean {
  if (seenInTab.has(key)) return false;
  seenInTab.add(key);
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[];
    if (seen.includes(key)) return false;
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, key].slice(-SEEN_LIMIT)));
  } catch {}
  return true;
}

// ── 소리 ── 브라우저는 사용자가 한 번이라도 화면을 누른 뒤에만 소리를 허용함
let audio: AudioContext | null = null;

export function unlockSound(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume().catch(() => {});
  } catch {}
}

export function playAlarmSound(): void {
  if (audio?.state !== 'running') return;
  for (const delay of [0, 0.25]) {
    const at = audio.currentTime + delay;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.3, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.2);
  }
}

// ── 브라우저(OS) 알림 권한 ── 사용자가 버튼을 누른 순간에만 물어볼 수 있음
export type AlarmPermission = NotificationPermission | 'unsupported';

export function getAlarmPermission(): AlarmPermission {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestAlarmPermission(): Promise<void> {
  if (getAlarmPermission() !== 'default') return;
  await Notification.requestPermission().catch(() => {});
  window.dispatchEvent(new Event(SETTING_EVENT));
}

// ── 알림 띄우기: 화면 안 배너 + 소리, 다른 창을 보고 있으면 OS 알림도 ──
export function fireAlarm(alarm: Alarm): void {
  if (!claim(alarm.key)) return;
  window.dispatchEvent(new CustomEvent<Alarm>(ALARM_EVENT, { detail: alarm }));
  playAlarmSound();
  if (document.hasFocus() || getAlarmPermission() !== 'granted') return;
  try {
    const notification = new Notification(alarm.title, { body: alarm.body, tag: alarm.key, icon: '/JolGSM_logo_transparent.png' });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {} // 안드로이드 크롬은 이 방식의 알림을 막음 — 화면 안 배너만 보임
}
