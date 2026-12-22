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
  return state || { active: false, domains: [], lastBeat: 0 };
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

async function start(rawDomains) {
  const domains = normalize(rawDomains);
  const prev = await getState();
  await applyRules(domains);
  await chrome.storage.local.set({ state: { active: true, domains, lastBeat: Date.now() } });
  // 목록이 바뀌었거나 처음 켜질 때만 열린 탭을 정리한다 (신호마다 하면 불필요)
  if (!prev.active || prev.domains.join() !== domains.join()) await blockOpenTabs(domains);
  return { active: true, count: domains.length };
}

async function stop() {
  await applyRules([]);
  await chrome.storage.local.set({ state: { active: false, domains: [], lastBeat: 0 } });
  return { active: false, count: 0 };
}

chrome.runtime.onMessageExternal.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg && msg.type) {
      case 'ping': {
        const s = await getState();
        return { ok: true, version: chrome.runtime.getManifest().version, active: s.active, count: s.domains.length };
      }
      case 'start': return { ok: true, ...(await start(msg.domains)) };
      case 'stop': return { ok: true, ...(await stop()) };
      default: return { ok: false, error: 'unknown message' };
    }
  })().then(sendResponse).catch((e) => sendResponse({ ok: false, error: String(e) }));
  return true; // 비동기 응답
});

// 안내 화면이 '아직 차단 중인지' 물어볼 때
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'status') {
    getState().then((s) => sendResponse({ active: s.active }));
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
