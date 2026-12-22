// 웹 차단 에이전트(JolGSM-vpn-agent, Windows 트레이 앱) 클라이언트
// 에이전트는 사용자 PC에서 돌며 로컬 DNS 로 차단 목록의 사이트를 막는다. 백엔드가 아니라 127.0.0.1 로 직접 호출.
// - POST /start {token}: 에이전트가 게이트웨이(/block-rules)에서 규칙을 받아 차단 시작
// - POST /stop {token}: 차단 해제 (시작한 본인 토큰만 가능)
// - GET /status: 차단 여부
// 에이전트가 없거나 꺼져 있으면 모두 조용히 실패 — 세션은 차단 없이 진행됨

const AGENT_BASE = (process.env.NEXT_PUBLIC_BLOCK_AGENT_URL || 'http://127.0.0.1:39281').replace(/\/$/, '');
const TIMEOUT_MS = 8000;
export const BLOCK_HEARTBEAT_MS = 60_000; // 에이전트는 3분간 신호가 없으면 차단을 스스로 풂

interface AgentResponse {
  success: boolean;
  message?: string;
  blocking: boolean;
  rule_count?: number;
}

export interface BlockAgentStatus {
  blocking: boolean;
  ruleCount: number;
}

async function request(path: string, init?: RequestInit): Promise<AgentResponse> {
  const res = await fetch(`${AGENT_BASE}${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body = (await res.json().catch(() => null)) as AgentResponse | null;
  if (!res.ok || !body) throw new Error(body?.message ?? `차단 에이전트 오류 (HTTP ${res.status})`);
  return body;
}

const withToken = (token: string): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token }),
});

const toStatus = (r: AgentResponse): BlockAgentStatus => ({ blocking: r.blocking, ruleCount: r.rule_count ?? 0 });

// 에이전트가 실행 중인지 — 꺼져 있거나 브라우저가 막으면 false
export async function getBlockAgentStatus(): Promise<BlockAgentStatus | null> {
  try {
    return toStatus(await request('/status'));
  } catch {
    return null;
  }
}

export async function startBlocking(token: string): Promise<BlockAgentStatus> {
  return toStatus(await request('/start', withToken(token)));
}

// keepalive: 화면을 떠나거나 탭을 닫는 도중에도 해제 요청이 끝까지 전달되게 함
export async function stopBlocking(token: string): Promise<BlockAgentStatus> {
  return toStatus(await request('/stop', { ...withToken(token), keepalive: true }));
}
