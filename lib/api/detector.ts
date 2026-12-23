// 졸음·딴짓 감지 로컬 헬퍼(detector-helper/server.py) 클라이언트
// 헬퍼는 백엔드가 아니라 사용자 PC에서 돌아가는 별도 서버라 apiClient(백엔드 공통 응답 형식)를 쓰지 않음
// 기본값 /detector: next.config.ts의 rewrites가 DETECTOR_URL(기본 http://127.0.0.1:8765)로 전달

const DETECTOR_BASE = (process.env.NEXT_PUBLIC_DETECTOR_URL || '/detector').replace(/\/$/, '');

export interface DetectorStatus {
  running: boolean;
  sessionId?: string;
  active: ('drowsy' | 'distraction')[];
  perclos: number;
  drowsyCount: number;
  distractionCount: number;
  sentCount: number;
  failedCount: number;
  lastError: string | null;
}

interface DetectorStatusResponse {
  running: boolean;
  session_id?: string;
  active?: ('drowsy' | 'distraction')[];
  perclos?: number;
  drowsy_count?: number;
  distraction_count?: number;
  sent_count?: number;
  failed_count?: number;
  last_error?: string | null;
}

function toStatus(res: DetectorStatusResponse): DetectorStatus {
  return {
    running: res.running,
    sessionId: res.session_id,
    active: res.active ?? [],
    perclos: res.perclos ?? 0,
    drowsyCount: res.drowsy_count ?? 0,
    distractionCount: res.distraction_count ?? 0,
    sentCount: res.sent_count ?? 0,
    failedCount: res.failed_count ?? 0,
    lastError: res.last_error ?? null,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${DETECTOR_BASE}${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail ?? `감지 헬퍼 오류 (HTTP ${res.status})`);
  }
  return res.json();
}

// 여러 사용자가 같은 감지 서버를 쓸 수 있도록, 어느 세션의 요청인지 헤더로 알려줌
const SESSION_HEADER = 'X-Detector-Session';
// /start 때 서버가 발급하는 세션 키 — 이후 요청마다 보내야 하며, 세션 ID만으로는 남이 조작할 수 없음
const KEY_HEADER = 'X-Detector-Key';
let currentSessionId: string | null = null;
let currentKey: string | null = null;
const sessionHeader = (): Record<string, string> => ({
  ...(currentSessionId ? { [SESSION_HEADER]: currentSessionId } : {}),
  ...(currentKey ? { [KEY_HEADER]: currentKey } : {}),
});

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...sessionHeader() },
  body: JSON.stringify(body),
});

// 헬퍼가 실행 중인지 확인 — 꺼져 있으면 false (감지 없이 세션 진행)
export async function isDetectorAvailable(): Promise<boolean> {
  try {
    const res = await request<{ ok: boolean }>('/health');
    return res.ok;
  } catch {
    return false;
  }
}

export async function startDetector(sessionId: string, accessToken: string): Promise<DetectorStatus> {
  currentSessionId = sessionId;
  currentKey = null;
  const res = await request<DetectorStatusResponse & { key?: string }>(
    '/start',
    json({ session_id: sessionId, access_token: accessToken })
  );
  currentKey = res.key ?? null;
  return toStatus(res);
}

export async function updateDetectorToken(accessToken: string): Promise<void> {
  await request('/token', json({ access_token: accessToken }));
}

export async function sendDetectorFrame(jpeg: Blob): Promise<DetectorStatus> {
  return toStatus(
    await request('/frame', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', ...sessionHeader() }, body: jpeg })
  );
}

// 진행 중인 이벤트를 확정하고 백엔드 전송이 끝날 때까지 기다린 뒤 응답함
export async function stopDetector(): Promise<DetectorStatus> {
  return toStatus(await request('/stop', { method: 'POST', headers: sessionHeader() }));
}
