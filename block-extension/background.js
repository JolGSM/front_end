// JolGSM 웹 차단 확장 프로그램 (Manifest V3)
// - 웹페이지(JolGSM)가 chrome.runtime.sendMessage 로 차단 목록을 보내면 declarativeNetRequest 규칙으로 막는다.
// - 이미 열려 있는 탭도 차단 안내 화면으로 바꾼다 (DNS/정책 방식과 달리 즉시 반영·즉시 해제).
// - 웹페이지가 60초마다 'start' 를 다시 보내 신호를 주고, 3분간 신호가 없으면 스스로 차단을 푼다.

const HEARTBEAT_TIMEOUT_MS = 3 * 60 * 1000;
const BLOCK_PAGE = chrome.runtime.getURL('blocked.html');
const ALL_TYPES = [
  'main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object',
  'xmlhttprequest', 'ping', 'media', 'websocket', 'webtransport', 'other',
];
// 차단 화면이 뜨면 딴짓(distraction) 이벤트를 백엔드로 보낸다 (세션 요약·통계에 합산됨)
const API_BASE = 'https://jolgsm.https.gsmsv.site/backend';
const EVENT_DURATION_MS = 3000;   // 차단 시각부터 이 시간을 딴짓 구간으로 기록
const DEDUPE_MS = 5000;           // 새로고침/연타로 같은 차단이 여러 번 세어지지 않게
const DOMAIN_RE = /^(?=.{1,253}$)([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/;

function normalize(list) {
  const out = new Set();
  for (const raw of Array.isArray(list) ? list : []) {
    let s = String(raw || '').trim().toLowerCase();
    if (!s) continue;
    try {
      if (s.includes('://')) s = new URL(s).hostname;
    } catch { continue; }
    s = s.replace(/^\*\./, '').split(/[/?#]/)[0].split(':')[0].replace(/\.$/, '');
    if (s.startsWith('www.') && s.indexOf('.', 4) > 0) s = s.slice(4);
    if (DOMAIN_RE.test(s)) out.add(s);
  }
  return [...out];
}

function hostMatches(host, domains) {
  return domains.some((d) => host === d || host.endsWith('.' + d));
}

async function getState() {
  const { state } = await chrome.storage.local.get('state');
  return state || { active: false, domains: [], lastBeat: 0, hits: 0, lastHit: 0 };
}

async function applyRules(domains) {
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  const addRules = [];
  domains.forEach((d, i) => {
    addRules.push({
      id: i * 2 + 1,
      priority: 1,
      action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: [d], resourceTypes: ['main_frame'] },
    });
    addRules.push({
      id: i * 2 + 2,
      priority: 1,
      action: { type: 'block' },
      condition: { requestDomains: [d], resourceTypes: ALL_TYPES.filter((t) => t !== 'main_frame') },
    });
  });
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map((r) => r.id),
    addRules,
  });
}

// 이미 열려 있는 탭 중 차단 대상은 안내 화면으로 보낸다 (원래 주소는 u 파라미터로 보관)
async function blockOpenTabs(domains) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.url || !/^https?:/.test(tab.url)) continue;
    let host;
    try { host = new URL(tab.url).hostname; } catch { continue; }
    if (hostMatches(host, domains)) {
      chrome.tabs.update(tab.id, { url: `${BLOCK_PAGE}?u=${encodeURIComponent(tab.url)}` }).catch(() => {});
    }
  }
}

async function start(rawDomains, session) {
  const domains = normalize(rawDomains);
  const prev = await getState();
  await applyRules(domains);
  const sessionId = session && session.sessionId ? String(session.sessionId) : prev.sessionId || null;
  const sameSession = sessionId && sessionId === prev.sessionId;
  await chrome.storage.local.set({
    state: {
      active: true, domains, lastBeat: Date.now(),
      sessionId,
      token: (session && session.token) || (sameSession ? prev.token : null) || null,
      apiBase: (session && session.apiBase) || prev.apiBase || API_BASE,
      hits: sameSession ? prev.hits || 0 : 0,   // 같은 세션이면(일시정지 후 재개 포함) 이어서, 세션이 바뀌면 처음부터 센다
      lastHit: sameSession ? prev.lastHit || 0 : 0,
      pending: prev.pending || [],
    },
  });
  await flushPending();
  // 목록이 바뀌었거나 처음 켜질 때만 열린 탭을 정리한다 (신호마다 하면 불필요)
  if (!prev.active || prev.domains.join() !== domains.join()) await blockOpenTabs(domains);
  return { active: true, count: domains.length };
}

async function stop() {
  const prev = await getState();
  await applyRules([]);
  // 횟수와 세션 ID는 남긴다 (일시정지 후 재개해도 카운터가 이어지게). 토큰은 지운다
  await chrome.storage.local.set({
    state: { active: false, domains: [], lastBeat: 0, hits: prev.hits || 0, lastHit: prev.lastHit || 0, sessionId: prev.sessionId || null },
  });
  return { active: false, count: 0 };
}

chrome.runtime.onMessageExternal.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg && msg.type) {
      case 'ping': {
        const s = await getState();
        return { ok: true, version: chrome.runtime.getManifest().version, active: s.active, count: s.domains.length };
      }
      case 'start': return { ok: true, ...(await start(msg.domains, msg)) };
      case 'stats': {
        const s = await getState();
        return { ok: true, active: s.active, hits: s.hits || 0 };
      }
      case 'stop': return { ok: true, ...(await stop()) };
      default: return { ok: false, error: 'unknown message' };
    }
  })().then(sendResponse).catch((e) => sendResponse({ ok: false, error: String(e) }));
  return true; // 비동기 응답
});

async function postDistraction(s, at) {
  const res = await fetch(`${s.apiBase || API_BASE}/ai/cv/sessions/${encodeURIComponent(s.sessionId)}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.token}` },
    body: JSON.stringify({
      event_type: 'distraction',
      start_time: new Date(at).toISOString(),
      end_time: new Date(at + EVENT_DURATION_MS).toISOString(),
    }),
  });
  if (!res.ok) console.warn('JolGSM: 딴짓 이벤트 전송 실패', res.status);
  return res.status;
}

// 세션 ID/토큰을 모를 때 들어온 차단은 모아 뒀다가, 알게 되면 보낸다
async function flushPending() {
  const s = await getState();
  if (!s.sessionId || !s.token || !(s.pending || []).length) return;
  const pending = s.pending;
  await chrome.storage.local.set({ state: { ...s, pending: [] } });
  for (const at of pending) await postDistraction(s, at).catch(() => {});
}

// 차단된 사이트에 들어가려 했음 → 딴짓 +1 (백엔드에 이벤트 전송)
async function recordBlockedVisit() {
  const s = await getState();
  const now = Date.now();
  if (!s.active) return '차단 꺼짐 상태라 세지 않음';
  if (now - (s.lastHit || 0) < DEDUPE_MS) return `직전 차단 ${Math.round((now - (s.lastHit || 0)) / 1000)}초 전이라 묶음(5초 이내)`;
  await chrome.storage.local.set({ state: { ...s, hits: (s.hits || 0) + 1, lastHit: now } });
  if (!s.sessionId || !s.token) {
    const cur = await getState();
    await chrome.storage.local.set({ state: { ...cur, pending: [...(cur.pending || []), now] } });
    return '카운터 +1 (세션 정보 대기 중 → 곧 서버로 전송)';
  }
  try {
    return `카운터 +1, 서버 전송 HTTP ${await postDistraction(s, now)}`;
  } catch (e) {
    console.warn('JolGSM: 딴짓 이벤트 전송 실패', e);
    return `카운터 +1, 서버 전송 실패: ${e}`;
  }
}

// 안내 화면이 '아직 차단 중인지' 물어볼 때 / 차단 화면이 떴을 때
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'status') {
    getState().then((s) => sendResponse({ active: s.active }));
    return true;
  }
  if (msg && msg.type === 'blocked') {
    recordBlockedVisit().then((note) => sendResponse({ ok: true, note })).catch((e) => sendResponse({ ok: false, note: String(e) }));
    return true;
  }
});

// 신호가 끊기면(탭 닫힘/브라우저 종료 등) 스스로 해제
chrome.alarms.create('heartbeat-check', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'heartbeat-check') return;
  const s = await getState();
  if (s.active && Date.now() - s.lastBeat > HEARTBEAT_TIMEOUT_MS) await stop();
});

// 브라우저를 다시 켰을 때 신호가 오래 끊겨 있었다면 규칙을 정리
chrome.runtime.onStartup.addListener(async () => {
  const s = await getState();
  if (s.active && Date.now() - s.lastBeat > HEARTBEAT_TIMEOUT_MS) await stop();
});
