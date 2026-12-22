// 웹 차단 Chrome 확장 프로그램(block-extension/) 클라이언트
// 확장은 사용자 브라우저에 설치돼 있고, 이 페이지가 chrome.runtime.sendMessage 로 차단 목록을 직접 건넨다.
// - 규칙 반영/해제가 즉시 일어난다 (이미 열려 있는 탭 포함)
// - 설치돼 있지 않으면 모두 조용히 실패 — 호출하는 쪽에서 에이전트로 넘어간다

// manifest.json 의 key 로 고정된 확장 ID
export const BLOCK_EXTENSION_ID =
  process.env.NEXT_PUBLIC_BLOCK_EXTENSION_ID || 'gajjmmgmbhhoeebahfchadgagiadedoh';

const TIMEOUT_MS = 2500;

interface ExtensionReply {
  ok: boolean;
  version?: string;
  active?: boolean;
  count?: number;
  error?: string;
}

interface ChromeRuntime {
  sendMessage: (id: string, msg: unknown, cb: (res?: ExtensionReply) => void) => void;
  lastError?: unknown;
}

function runtime(): ChromeRuntime | null {
  const c = (globalThis as { chrome?: { runtime?: ChromeRuntime } }).chrome;
  return c?.runtime?.sendMessage ? c.runtime : null;
}

function send(msg: unknown): Promise<ExtensionReply> {
  return new Promise((resolve, reject) => {
    const rt = runtime();
    if (!rt) return reject(new Error('확장 프로그램을 쓸 수 없는 브라우저입니다'));
    const timer = setTimeout(() => reject(new Error('확장 프로그램 응답 없음')), TIMEOUT_MS);
    try {
      rt.sendMessage(BLOCK_EXTENSION_ID, msg, (res) => {
        clearTimeout(timer);
        if (rt.lastError || !res) return reject(new Error('확장 프로그램이 설치되어 있지 않습니다'));
        if (!res.ok) return reject(new Error(res.error ?? '확장 프로그램 오류'));
        resolve(res);
      });
    } catch (e) {
      clearTimeout(timer);
      reject(e instanceof Error ? e : new Error('확장 프로그램 호출 실패'));
    }
  });
}

export async function isBlockExtensionInstalled(): Promise<boolean> {
  try {
    await send({ type: 'ping' });
    return true;
  } catch {
    return false;
  }
}

// domains: 차단할 URL 패턴 목록 (확장이 도메인으로 정리한다)
export async function startExtensionBlocking(domains: string[]): Promise<void> {
  await send({ type: 'start', domains });
}

export async function stopExtensionBlocking(): Promise<void> {
  await send({ type: 'stop' });
}
