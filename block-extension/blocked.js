// 세션이 끝나 차단이 풀리면, 원래 열려 있던 주소(u)로 자동으로 돌아간다
const original = new URLSearchParams(location.search).get('u');
// 주소창/링크로 직접 들어온 경우(u 없음)만 딴짓으로 센다. 세션 시작 때 이미 열려 있던 탭을 돌린 경우(u 있음)는 세지 않는다
if (!original) chrome.runtime.sendMessage({ type: 'blocked' }, () => void chrome.runtime.lastError);

setInterval(() => {
  chrome.runtime.sendMessage({ type: 'status' }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res && !res.active && original && /^https?:/.test(original)) location.replace(original);
  });
}, 3000);
