# JolGSM 프론트엔드 연동 현황

> 이 문서는 백엔드가 제공한 연동 가이드(`/auth`, `/rooms` 등 API 스펙)를 기준으로,
> **프론트엔드 코드가 실제로 무엇을 어떻게 구현했는지**를 정리한 문서입니다.
> 코드 주석에 남겨둔 `⚠️` 표시(필드명 추정 등)를 이 문서 하단에 모아뒀으니,
> 백엔드 스키마가 확정되면 해당 항목만 확인해서 고치면 됩니다.

## 1. 아키텍처

```
컴포넌트 → hooks/use*.ts (React Query) → lib/api/*.ts (도메인별 함수) → lib/api/client.ts (공통 처리) → gateway
```

- 모든 REST 요청은 [lib/api/client.ts](lib/api/client.ts)의 `apiClient()` 한 곳을 거칩니다.
- 도메인별 API 함수(`lib/api/plans.ts`, `sessions.ts`, `rooms.ts` 등)는 백엔드 응답(snake_case)을
  프론트 도메인 타입(camelCase, 한글 라벨 등)으로 변환하는 역할까지 담당합니다.
- 화면(컴포넌트)은 도메인 타입만 알면 되고, 백엔드 응답 형태를 직접 다루지 않습니다.

## 2. 환경변수 ([.env.local.example](.env.local.example))

| 변수 | 용도 | 비워두면 |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | REST API 베이스 (gateway) | `apiClient`가 상대경로로 호출 (빈 문자열) |
| `NEXT_PUBLIC_WS_URL` | 스터디룸 채팅 WebSocket 베이스 | `NEXT_PUBLIC_API_URL`의 `http`→`ws`로 유추 |

## 3. 공통 요청/응답 처리 ([lib/api/client.ts](lib/api/client.ts))

- `{success, data}` / `{success, error}` 봉투를 까서 `data`만 리턴하거나, 실패 시 `ApiError(code, message)`를 던짐 ([types/api.ts](types/api.ts)).
- 매 요청에 `Authorization: Bearer {access_token}`을 `sessionStorage`에서 읽어 자동 첨부.
- **401(`AUTH_TOKEN_INVALID`) 처리**: 최초 요청이 이 에러로 실패하면 `/auth/refresh`를 자동 호출해 토큰을 갱신한 뒤 **원래 요청을 1회만 재시도**합니다. 재발급 자체가 실패하면 토큰을 지우고 에러를 그대로 던짐(무한루프 방지, `/auth/refresh` 엔드포인트 자체는 재시도 대상에서 제외).
- 동시에 여러 요청이 한꺼번에 401을 맞아도 `refreshPromise`를 공유해서 재발급 요청은 한 번만 나갑니다.

## 4. 인증 흐름 실제 구현

| 문서 스펙 | 프론트 구현 |
|---|---|
| `code_verifier`를 sessionStorage에 저장 | 동일 — [lib/api/auth.ts](lib/api/auth.ts) `jolgsm_oauth_code_verifier` |
| `refresh_token`은 httpOnly 쿠키 권장 | **미구현.** 백엔드가 쿠키로 내려주는지 미확인이라 우선 `access_token`/`refresh_token` 둘 다 `sessionStorage`에 저장 ([lib/auth/token-storage.ts](lib/auth/token-storage.ts)). 탭을 닫으면 로그아웃됨. 쿠키 방식 확정되면 이 파일만 바꾸면 됨 |
| `/auth/oauth/callback` | [app/callback/page.tsx](app/callback/page.tsx) — `code` 쿼리파라미터를 읽어 `completeOAuthLogin` 호출 후 `/dashboard`로 이동, 실패 시 에러 메시지 표시 |

## 5. 도메인별 연동 현황

| 도메인 | 상태 | 구현 위치 |
|---|---|---|
| 인증 (OAuth/refresh/logout) | ✅ 실 연동 | `lib/api/auth.ts` |
| 캘린더/일정 | ✅ 실 연동 | `lib/api/plans.ts`, `hooks/usePlans.ts` |
| 세션 (시작/일시정지/재개/종료) | ✅ 실 연동 (필드명 추정) | `lib/api/sessions.ts` |
| 화상 룸 (목록/생성/입장/채팅내역) | ✅ 실 연동 (필드명 추정) | `lib/api/rooms.ts` |
| 룸 WebSocket (채팅/입퇴장) | ✅ 실 연동 | `hooks/useRoomSocket.ts` |
| AI 피드백 히스토리 | ✅ 실 연동 (필드명 추정) | `lib/api/feedback.ts` |
| 프로필 (조회/수정/검색) | ✅ 실 연동 (필드명 추정) | `lib/api/users.ts` |
| 친구 (요청/수락/거절/목록) | ✅ 실 연동 (필드명 추정) | `lib/api/friends.ts` |
| 스트릭 (`GET /streaks`) | ✅ 실 연동 (필드명 추정) | `lib/api/users.ts`의 `fetchStreakDays` |
| 대시보드 통계 (`activity-stats`, `pattern`, `weekly-report`, `execution-rate`) | ❌ 목업 | `lib/mock/stats.mock.ts` — 응답 필드명이 문서에 없어 보류 |
| 뱃지 (`GET /badges`), 최고 연속기록, 요일별 완료여부 | ❌ 목업 | `lib/mock/achievements.mock.ts` |
| 스터디룸 로비 카드 일부(참가자 프리뷰 등 상세) | ⚠️ 혼재 | `lib/mock/rooms.mock.ts`가 일부 화면에서 여전히 참조됨 (`app/study-room/page.tsx` 등) — `rooms.ts` 실연동과 병행 중이니 정리 필요 |
| 세션 요약 화면의 CV/AI 통계 | ❌ 목업 | `components/session/SessionSummary.tsx` — 총 세션시간만 실제값, 나머지(집중률/졸음·딴짓 감지/타임라인/AI 피드백 텍스트)는 정적 목업 |
| 차단 URL (`/block-rules/...`) | ❌ 미착수 | 프론트에 해당 API 파일 없음 |
| 학교 정보 (`/school/...`) | ❌ 미착수 | 프론트에 해당 API 파일 없음 |
| AI-CV 이벤트 기록/통계 (`/ai/cv/...`) | ❌ 미착수 | `useCameraDetection.ts`는 카메라 스트림 연결만 담당, 서버 전송 로직 없음 |
| `hooks/useExecutionRate.ts`, `hooks/useAiFeedback.ts` | ❌ 빈 파일 | 아직 내용 없는 스텁 |

## 6. WebSocket ([hooks/useRoomSocket.ts](hooks/useRoomSocket.ts))

- 접속 URL: `${NEXT_PUBLIC_WS_URL}/rooms/{roomId}/ws?token={access_token}` — gateway가 아니라 room-service로 직결(nginx `/ws/rooms/`)되는 문서 스펙 그대로 구현.
- 토큰 또는 WS 베이스가 없으면 아예 연결을 시도하지 않고 조용히 스킵.
- 처리하는 이벤트: `chat:receive`, `room:user_joined`, `room:user_left`. **`room:deleted`, `room:invited`, `friend:request_received`, `friend:request_accepted`는 아직 핸들링하지 않음** — 문서 7절에 정의돼 있지만 프론트 소켓 훅에는 없는 케이스라 추가 구현 필요.
- `chat:receive`는 서버가 `nickname`을 내려주지 않아 프론트가 들고 있는 `participants` 목록에서 보정.

## 7. 백엔드에 확인이 필요한 필드명 추정 목록

프론트 코드 곳곳(`⚠️` 주석)에 "문서에 필드명이 없어 캘린더/인증 관례(snake_case)로 추정"이라고 표시된 것들입니다. 백엔드 스키마가 확정되면 아래 파일의 인터페이스만 맞추면 됩니다.

| 파일 | 추정한 필드 |
|---|---|
| `lib/api/sessions.ts` | 요청 `title`/`target_duration`, 응답 `status`(`in_progress`/`paused`/`ended`) |
| `lib/api/rooms.ts` | 응답 `visibility`(`public`/`private`), `status`(`in_progress`/`waiting`), `camera_required`, `participants[]` |
| `lib/api/feedback.ts` | 응답 `type`(`schedule`/`session`/`daily`), `title`, `message`, `created_at` |
| `lib/api/users.ts` | 응답 `visibility`(`public`/`friends`/`private`), `GET /streaks` 응답의 `current_streak` |
| `lib/api/friends.ts` | 친구 요청 응답 필드명(단, `friend:request_received` WS 이벤트와 동일하게 맞춰 신뢰도 높임), 친구 목록의 온라인 상태값(현재 API 없어 전부 `offline` 고정) |
| `lib/api/plans.ts` | 백엔드 일정 스키마에 `targetDuration`/`priority`가 없어 **프론트에서만 관리** — 조회 시 `start_at`/`end_at` 시간차로 duration 역산, priority는 기본값(`보통`)으로 채움 |

## 8. 다음 작업 제안

1. `lib/mock/*.mock.ts` 세 개(대시보드 통계, 뱃지/스트릭 상세, 룸 프리뷰 일부)를 실 API로 교체 — 백엔드 응답 스키마 확정이 선행 조건.
2. `useRoomSocket`에 `room:deleted`/`room:invited`/`friend:*` 이벤트 핸들링 추가.
3. `block-rules`, `school`, `ai/cv` 세 도메인은 `lib/api/*.ts` 파일 자체가 없음 — 화면 요구사항 정리 후 착수.
4. `refresh_token` 저장을 문서 권장대로 httpOnly 쿠키로 전환할지 여부 백엔드와 확정.
