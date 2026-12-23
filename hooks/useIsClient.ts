// 브라우저에서 화면이 붙은 뒤에만 true — 서버(빌드 시 미리 그린 HTML)에서는 false
// 오늘 날짜·현재 시각으로 그리는 화면은 빌드한 날과 접속한 날이 다르면 서버 HTML과 브라우저 결과가 달라져
// React hydration 오류(#418)가 남 → 그런 화면은 이 값이 true일 때만 내용을 그림

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
