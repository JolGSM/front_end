// 세션이 끝나 차단이 풀리면, 원래 열려 있던 주소(u)로 자동으로 돌아간다
const original = new URLSearchParams(location.search).get('u');
setInterval(() => {
  chrome.runtime.sendMessage({ type: 'status' }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res && !res.active && original && /^https?:/.test(original)) location.replace(original);
  });
}, 3000);
