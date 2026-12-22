# JolGSM 프론트엔드 코드 전체 정리

`main` 기준(PR #27까지) + PR #28(CV 스트림 구독)을 반영한 현재 코드 구조 문서.
각 파일이 무슨 일을 하는지, 화면 → 훅 → API → 백엔드가 어떻게 이어지는지를 기능별로 정리한다.

- 백엔드: https://github.com/JolGSM/back_end (FastAPI 마이크로서비스, gateway :8000)
- AI: https://github.com/JolGSM/ai_dp (졸음·딴짓 감지 모델, LLM 피드백)
- 백엔드/AI 쪽에 남은 문제: [`backend-ai-issues.md`](./backend-ai-issues.md)

---

## 1. 기술 스택

| 항목 | 내용 |
|---|---|
| 프레임워크 | **Next.js 16.2** (App Router, Turbopack) — `middleware` 대신 `proxy.ts`, Route Handler의 `params`는 `Promise` |
| UI | React 19, TypeScript, Tailwind CSS v4 (CSS 우선 설정, 클래스 기반 다크 모드) |
| 서버 상태 | TanStack Query v5 (일정 등) |
| 화상 통화 | `livekit-client` (스터디룸 영상·음성·화면 공유) |
| 실행 | `npm run dev` (개발), `npm run build && npm start` (배포), `npm run lint` |

---

## 2. 전체 구조 한눈에 보기

```
브라우저
 ├─ 화면(app/**/page.tsx) ── 컴포넌트(components/**)
 │       └─ 훅(hooks/**) ── API 함수(lib/api/**)
 │                              │
 │   ┌──────────────────────────┼──────────────────────────────┐
 │   ▼                          ▼                              ▼
 │ /api/proxy/* (Next 서버)   WebSocket 직접 연결              사용자 PC 로컬 프로그램
 │   │ 쿠키 토큰 → Bearer       ├─ room-service :8007 (채팅)     ├─ 감지 헬퍼 :8765 (/detector/*)
 │   ▼                         ├─ ai-service :8005 (CV 스트림)   └─ 웹 차단 에이전트 :39281
 │ 백엔드 gateway :8000        └─ LiveKit (화상 통화)
```

### 폴더 구조

| 폴더 | 내용 |
|---|---|
| `app/` | 화면(URL 하나 = `page.tsx` 하나), 각 화면의 `layout.tsx`(탭 제목), `api/`(Next 서버 Route Handler) |
| `components/` | 화면별 UI 조각 (`common/`, `dashboard/`, `calendar/`, `session/`, `room/` …) |
| `hooks/` | 상태·실시간 연결 로직 (카메라, WebSocket, 타이머, 감지 등) |
| `lib/api/` | 백엔드·로컬 프로그램 호출 함수 (응답을 프론트 타입으로 변환) |
| `lib/server/` | Next 서버 전용 코드 (로그인 쿠키 관리) |
| `lib/utils/` | 날짜, 일정 상태 계산 등 공통 유틸 |
| `types/` | 도메인 타입 |
| `detector-helper/` | 졸음·딴짓 감지 로컬 헬퍼 서버 (Python, ai_dp 모델 사용) |
| `docs/` | 문서 |

---

## 3. 전역 파일

| 파일 | 역할 |
|---|---|
| [`app/layout.tsx`](../app/layout.tsx) | 루트 레이아웃. 기본 메타데이터(제목 템플릿), 다크 모드 깜빡임 방지 인라인 스크립트 |
| [`app/providers.tsx`](../app/providers.tsx) | `ThemeProvider` + TanStack Query `QueryClientProvider` |
| [`app/theme-provider.tsx`](../app/theme-provider.tsx) | 다크/라이트 모드. 기본은 시스템 설정을 따르고, 고르면 `localStorage`에 저장 (`useSyncExternalStore`로 탭 간 동기화) |
| [`app/globals.css`](../app/globals.css) | Tailwind import, 다크 모드 variant, 애니메이션 keyframes |
| [`app/page.tsx`](../app/page.tsx) | `/` — `proxy.ts`가 먼저 로그인 여부로 `/dashboard` 또는 `/login`으로 보냄 |
| [`app/not-found.tsx`](../app/not-found.tsx) | 한국어 404 화면 |
| [`app/icon.svg`](../app/icon.svg) | 파비콘 |
| `app/*/layout.tsx` | 화면별 탭 제목(metadata)만 지정 |
| [`proxy.ts`](../proxy.ts) | 페이지 접근 제어(옛 middleware). 로그인 쿠키가 없으면 `/login?next=원래주소`, 로그인 상태로 `/login`에 오면 `/dashboard`. 공개 경로: `/login`, `/signup`, `/callback`, `/auth/callback` |
| [`next.config.ts`](../next.config.ts) | `/detector/*` → 감지 헬퍼(`DETECTOR_URL`, 기본 `http://127.0.0.1:8765`) rewrite |

### 공통 컴포넌트 (`components/common/`)

| 파일 | 역할 |
|---|---|
| [`Header.tsx`](../components/common/Header.tsx) | 메뉴. md(768px) 이상은 왼쪽 사이드바, 그 미만은 위쪽 바 + ☰ 서랍 메뉴. 링크는 hover 시에만 prefetch |
| [`Logo.tsx`](../components/common/Logo.tsx) | 로고 이미지, 누르면 `/dashboard` |
| [`Skeleton.tsx`](../components/common/Skeleton.tsx) | 로딩 자리표시자 (스크린리더용 "불러오는 중" 포함) |
| [`Loading.tsx`](../components/common/Loading.tsx), [`Empty.tsx`](../components/common/Empty.tsx) | 로딩 / 데이터 없음 문구 |
| [`EyeIcon.tsx`](../components/common/EyeIcon.tsx) | 비밀번호 보이기/숨기기 아이콘 |

---

## 4. 로그인·인증 (DataGSM OAuth + PKCE, httpOnly 쿠키)

**토큰은 브라우저 JS가 절대 볼 수 없다.** Next 서버가 httpOnly 쿠키로 들고 있고, 모든 API 요청은 `/api/proxy/*`를 거친다.

```
[로그인] /login → /api/auth/login → 백엔드 /auth/oauth/url → DataGSM 로그인
        → /callback?code= → /api/auth/callback → 백엔드에서 토큰 교환 → 쿠키 저장 → ?next 화면
[API]    apiClient('/rooms') → /api/proxy/rooms → (쿠키 → Authorization: Bearer) → gateway
        → 401이면 리프레시 토큰으로 재발급 후 한 번 더 → 그래도 실패면 /login?expired=1
[WS]     getRealtimeToken() → /api/auth/ws-token → 짧게 사는 액세스 토큰만 받아 ?token= 에 붙임
```

| 쿠키 | 내용 |
|---|---|
| `jolgsm_at` | 액세스 토큰 |
| `jolgsm_rt` | 리프레시 토큰 (브라우저로 절대 안 나감) |
| `jolgsm_cv` | 로그인 중에만 쓰는 PKCE `code_verifier` |
| `jolgsm_next` | 로그인 후 돌아갈 주소 |

| 파일 | 역할 |
|---|---|
| [`app/login/page.tsx`](../app/login/page.tsx) | "DataGSM으로 로그인" 버튼. `?expired=1`(로그인 만료), `?error=` 안내 |
| [`app/callback/page.tsx`](../app/callback/page.tsx), [`app/auth/callback/page.tsx`](../app/auth/callback/page.tsx) | DataGSM이 돌려준 `code` 처리 (개발 모드에서 두 번 실행돼도 교환은 한 번) |
| [`app/signup/page.tsx`](../app/signup/page.tsx) | `/login`으로 이동 (로그인·가입 통합) |
| [`app/api/auth/login/route.ts`](../app/api/auth/login/route.ts) | 로그인 시작 — `code_verifier`를 쿠키에 숨기고 DataGSM으로 리다이렉트 |
| [`app/api/auth/callback/route.ts`](../app/api/auth/callback/route.ts) | `code` → 토큰 교환, 쿠키에만 저장 (응답 본문에 토큰 없음) |
| [`app/api/auth/logout/route.ts`](../app/api/auth/logout/route.ts) | 백엔드에 로그아웃 알림 + 쿠키 삭제 |
| [`app/api/auth/ws-token/route.ts`](../app/api/auth/ws-token/route.ts) | WebSocket·로컬 프로그램용 액세스 토큰 발급 |
| [`app/api/proxy/[...path]/route.ts`](../app/api/proxy/[...path]/route.ts) | 백엔드 중계. 401 시 재발급 1회 재시도, 동시 요청 중 토큰이 바뀌었으면 새 토큰으로 재시도, `..` 경로 차단 |
| [`lib/server/session.ts`](../lib/server/session.ts) | 쿠키 설정·삭제, 토큰 재발급, `backendBase()`(`BACKEND_URL` 또는 `https://<host>/backend`) |
| [`lib/api/auth.ts`](../lib/api/auth.ts) | `startOAuthLogin`, `completeOAuthLogin`, `logout`, `getRealtimeToken` |
| [`lib/api/client.ts`](../lib/api/client.ts) | 모든 API 호출의 공통 함수 `apiClient`. `{success,data}` 해석, `{detail}` 오류 변환, 204 처리, 401 시 로그인 화면 이동, `withQuery` |
| [`types/api.ts`](../types/api.ts) | 공통 응답 타입, `ApiError`(code·message·status) |

---

## 5. 화면별 정리

### 5.1 대시보드 `/dashboard`

| 파일 | 역할 |
|---|---|
| [`app/dashboard/page.tsx`](../app/dashboard/page.tsx) | 인사말 + "세션 시작", 요약 카드, 주간 실행률 차트, 오늘 일정, AI 인사이트 |
| [`SessionStatsCard.tsx`](../components/dashboard/SessionStatsCard.tsx) | 오늘 실행률 / 오늘 공부 시간 / 주간 실행률 / 평균 집중률 |
| [`ExecutionRateChart.tsx`](../components/dashboard/ExecutionRateChart.tsx) | 요일별 실행률 막대 그래프 (CSS 막대) |
| [`TodayScheduleStatusCard.tsx`](../components/dashboard/TodayScheduleStatusCard.tsx) | 오늘 일정 상태 (예정/진행중/종료 — 시간 기준 자동 갱신) |
| [`AiFeedbackCard.tsx`](../components/dashboard/AiFeedbackCard.tsx) | "오늘 종합 피드백 받기" → `POST /ai/llm/feedback/daily` (LLM이라 버튼을 눌렀을 때만) |

API: `/users/me`, `/calendar/events`, `/executions`, `/dashboard/weekly-report`, `/dashboard/execution-rate`

### 5.2 캘린더 `/calendar`

| 파일 | 역할 |
|---|---|
| [`app/calendar/page.tsx`](../app/calendar/page.tsx) | 달력 + 선택한 날짜의 일정 패널 (반응형) |
| [`CalendarGrid.tsx`](../components/calendar/CalendarGrid.tsx) | 월 달력 격자 (일정 있는 날 표시만, fetch 없음) |
| [`TodaySchedulePanel.tsx`](../components/calendar/TodaySchedulePanel.tsx) | 선택한 날짜 일정 목록·추가·수정·삭제 |
| [`PlanForm.tsx`](../components/calendar/PlanForm.tsx) | 일정 등록/수정 모달 (12시간제 + 오전/오후) |
| [`PlanList.tsx`](../components/calendar/PlanList.tsx) | 일정 목록 |
| [`PlanFeedbackCard.tsx`](../components/calendar/PlanFeedbackCard.tsx) | 일정 AI 사전 피드백 → `POST /ai/llm/feedback/schedule` |
| [`hooks/usePlans.ts`](../hooks/usePlans.ts) | 일정 조회·변경 (TanStack Query) |
| [`hooks/useNow.ts`](../hooks/useNow.ts), [`lib/utils/plan-status.ts`](../lib/utils/plan-status.ts) | 현재 시각 기준으로 예정 → 진행중 → 종료 자동 계산 (백엔드에 상태 필드 없음) |

API: `GET/POST /calendar/events`, `PATCH/DELETE /calendar/events/{id}`

### 5.3 학습 세션 `/session`

```
SessionPrepare(활동 선택·기기 확인) → [세션 시작] → 왼쪽 타이머 | 오른쪽 카메라(크기 조절) → [세션 종료] → /session/summary
```

| 파일 | 역할 |
|---|---|
| [`app/session/page.tsx`](../app/session/page.tsx) | 세션 시작/일시정지/재개/종료, 감지·웹 차단·CV 스트림 연결을 조립. 409(이미 진행 중)면 기존 세션을 이어서 씀 |
| [`SessionPrepare.tsx`](../components/session/SessionPrepare.tsx) | 오늘 일정에서 활동 선택, 카메라 미리보기, 감지 AI·웹 차단 에이전트 연결 여부 표시 |
| [`SessionControls.tsx`](../components/session/SessionControls.tsx) | 상단 바: 활동명, 목표 시간, 카메라 상태, 세션 종료 |
| [`ActivityTimer.tsx`](../components/session/ActivityTimer.tsx) | 실제 공부 시간 타이머, 정지/재개, 졸음·딴짓·정지 횟수 |
| [`CameraMonitor.tsx`](../components/session/CameraMonitor.tsx) | 오른쪽 카메라 패널. 기본 폭 65%, 왼쪽 손잡이 드래그(또는 ←/→ 키)로 크기 조절, 타이머 자리 320px 유지. CV 스트림 프레임이 오면 "AI 분석 보기" 전환 |
| [`hooks/useSessionTimer.ts`](../hooks/useSessionTimer.ts) | 1초마다 증가하는 로컬 타이머 (일시정지 중엔 공부 시간 멈춤) |
| [`hooks/useCameraDetection.ts`](../hooks/useCameraDetection.ts) | 웹캠 연결 (`enabled`가 true일 때만 `getUserMedia`), 스트림을 화상 통화에도 넘김 |
| [`hooks/useDetector.ts`](../hooks/useDetector.ts) | 웹캠 프레임(최대 초당 4장)을 로컬 감지 헬퍼로 보내 졸음·딴짓 판정. 헬퍼가 없으면 감지 없이 진행 |
| [`hooks/useCvStream.ts`](../hooks/useCvStream.ts) | **(PR #28)** ai-service CV 스트림 `/ws/cv/sessions/{id}/stream?token=` 구독 → 분석 프레임·상태·PERCLOS. 4001이면 토큰 재발급 후 재연결 |
| [`hooks/useBlockAgent.ts`](../hooks/useBlockAgent.ts) | 세션 진행 중에만 웹 차단 에이전트로 사이트 차단, 일시정지·종료·화면 이탈 시 해제 |
| [`app/session/summary/page.tsx`](../app/session/summary/page.tsx), [`SessionSummary.tsx`](../components/session/SessionSummary.tsx) | 종료 후 요약: 실제 공부 시간, 졸음·딴짓, 집중률(프론트 계산), 세션 AI 피드백 |

API: `POST /sessions`, `POST /sessions/{id}/pause|resume|end`, `GET /sessions`, `/ai/cv/sessions/{id}/summary`, `/ai/llm/feedback/session/{id}`, `/block-rules`

### 5.4 스터디룸 `/study-room`

```
로비(/study-room): 방 목록·검색·만들기·초대·미리보기·삭제(방장)
   → [입장] → /study-room/[roomId]: 카메라 권한 안내 → 참가자 영상 그리드 + 채팅 + 화면 공유
```

| 파일 | 역할 |
|---|---|
| [`app/study-room/page.tsx`](../app/study-room/page.tsx) | 로비. 방 목록, 방 만들기(친구 초대), 받은 초대, 비밀번호 입장, 방장 삭제, `?notice=room-deleted` 안내 |
| [`RoomSidebar.tsx`](../components/room/RoomSidebar.tsx) | 로비 왼쪽: 검색 + 참여 중 / 공개 방 목록 |
| [`RoomPreviewPanel.tsx`](../components/room/RoomPreviewPanel.tsx) | 선택한 방 정보, 입장, 방장 전용 "스터디룸 삭제" |
| [`CreateRoomModal.tsx`](../components/room/CreateRoomModal.tsx), [`RoomPasswordModal.tsx`](../components/room/RoomPasswordModal.tsx) | 방 만들기 / 비공개 방 비밀번호 |
| [`RoomIconPicker.tsx`](../components/room/RoomIconPicker.tsx), [`RoomIconDisplay.tsx`](../components/room/RoomIconDisplay.tsx), [`lib/utils/room-icon.ts`](../lib/utils/room-icon.ts) | 방 아이콘 (백엔드에 없는 필드라 브라우저에만 기억) |
| [`app/study-room/[roomId]/layout.tsx`](../app/study-room/[roomId]/layout.tsx) | 방 화면 틀(사이드바·채팅). 카메라 권한 전엔 안내 화면만, 방 삭제·연결 실패 안내 |
| [`room-context.tsx`](../app/study-room/[roomId]/room-context.tsx) | 방 상태를 한곳에서 관리: 내 정보, 입장 토큰, LiveKit, WebSocket, 참가자·채팅 닉네임, 초대 보내기, 방 삭제 + 다른 참여자 2초 후 자동 퇴장. 전체화면은 URL `?focus=1` |
| [`app/study-room/[roomId]/page.tsx`](../app/study-room/[roomId]/page.tsx) | 방 가운데: 상단 바 + 화면 공유 + 참가자 그리드 |
| [`RoomHeader.tsx`](../components/room/RoomHeader.tsx) | 전체 화면 / 화면 공유 / 방 삭제(방장) / 나가기 |
| [`ParticipantGrid.tsx`](../components/room/ParticipantGrid.tsx), [`ParticipantTile.tsx`](../components/room/ParticipantTile.tsx) | 참가자 수에 따라 열이 늘어나는 그리드, 내 카메라 + 다른 참가자 LiveKit 영상·음성 |
| [`ScreenShareView.tsx`](../components/room/ScreenShareView.tsx) | 화면 공유를 그리드 위에 크게 표시 |
| [`ChatPanel.tsx`](../components/room/ChatPanel.tsx) | 실시간 채팅 |
| [`CameraPermissionGate.tsx`](../components/room/CameraPermissionGate.tsx) | 입장 전 카메라 허용/건너뛰기 안내 |
| [`VoiceChannelSidebar.tsx`](../components/room/VoiceChannelSidebar.tsx) | 전체화면 모드의 참가자 패널 |
| [`hooks/useRoomSocket.ts`](../hooks/useRoomSocket.ts) | room-service WebSocket: 채팅, 입장/퇴장, `room:deleted` |
| [`hooks/useVideoCall.ts`](../hooks/useVideoCall.ts) | LiveKit 접속 (join 응답의 `livekit_url` + `join_token`), 내 카메라 트랙 퍼블리시, 원격 영상·화면 공유 |
| [`lib/utils/pending-invites.ts`](../lib/utils/pending-invites.ts) | 방 만들 때 고른 초대를 WS 접속 후에 보내기 위한 임시 저장 |

API: `GET/POST /rooms`, `GET/DELETE /rooms/{id}`, `POST /rooms/{id}/join`, `GET /rooms/{id}/messages`, `POST /rooms/{id}/invites`, 받은 초대 목록
최대 인원 9명(`MAX_ROOM_PARTICIPANTS`, 서버 고정값)

### 5.5 통계 `/stats`

| 파일 | 역할 |
|---|---|
| [`app/stats/page.tsx`](../app/stats/page.tsx) | 활동별 통계 / 패턴 분석을 화살표로 넘겨 봄 |
| [`ActivityStatsView.tsx`](../components/stats/ActivityStatsView.tsx) | 누적 공부 시간·세션 수·평균 + 졸음/딴짓 (`/dashboard/activity-stats`, `/ai/cv/users/{id}/summary`) |
| [`PatternAnalysisView.tsx`](../components/stats/PatternAnalysisView.tsx) | 패턴 요약 문장, 요일별·최근 4주 실행률 (`/dashboard/pattern`, `/dashboard/weekly-report`) |

### 5.6 성취 `/achievements`

| 파일 | 역할 |
|---|---|
| [`app/achievements/page.tsx`](../app/achievements/page.tsx) | 연속 학습 스트릭 + 뱃지 (`/streaks`, `/badges`, `/dashboard/weekly-report`) |
| [`StreakHeroCard.tsx`](../components/achievements/StreakHeroCard.tsx) | 스트릭 + 이번 주 요일별 완료 |
| [`BadgeGrid.tsx`](../components/achievements/BadgeGrid.tsx) | 뱃지 그리드 (미달성은 흐리게) |

### 5.7 피드백 `/feedback`

| 파일 | 역할 |
|---|---|
| [`app/feedback/page.tsx`](../app/feedback/page.tsx) | AI 피드백 히스토리 (사전/세션/일일 필터) — `GET /ai/llm/feedback` |
| [`FeedbackCard.tsx`](../components/feedback/FeedbackCard.tsx) | 피드백 카드 |

### 5.8 친구 `/friends`

| 파일 | 역할 |
|---|---|
| [`app/friends/page.tsx`](../app/friends/page.tsx) | 닉네임 검색 + 친구 요청 보내기, 받은 요청 수락/거절 |
| [`FriendSearchResultCard.tsx`](../components/friends/FriendSearchResultCard.tsx), [`FriendRequestCard.tsx`](../components/friends/FriendRequestCard.tsx) | 검색 결과 / 받은 요청 카드 |

API: `/users/search`, `/friends`, `/friends/requests`, `POST /friends/requests/{id}/accept|reject`, `DELETE /friends/{id}`

### 5.9 프로필 `/profile`

| 파일 | 역할 |
|---|---|
| [`app/profile/page.tsx`](../app/profile/page.tsx) | 내 정보, 통계, 대표 뱃지, 친구 목록, 프로필 편집 |
| [`ProfileHeader.tsx`](../components/profile/ProfileHeader.tsx), [`ProfileStatsRow.tsx`](../components/profile/ProfileStatsRow.tsx), [`BadgeShowcase.tsx`](../components/profile/BadgeShowcase.tsx) | 상단 정보 / 요약 카드 / 대표 뱃지 |
| [`FriendsList.tsx`](../components/profile/FriendsList.tsx) | 친구 목록 일부 + "전체보기" |
| [`ProfileEditModal.tsx`](../components/profile/ProfileEditModal.tsx) | 닉네임·소개 수정 (`PATCH /users/me`). 공개 범위는 서버에 저장 안 됨 |

### 5.10 설정 `/settings`

| 파일 | 역할 |
|---|---|
| [`app/settings/page.tsx`](../app/settings/page.tsx) | 프로필, CV 감지·알림(로컬 상태만), 다크 모드, 웹 차단 목록, 로그아웃 |
| [`WebBlockSection.tsx`](../components/settings/WebBlockSection.tsx) | 차단 사이트 등록/삭제/전체 on·off (`/block-rules`) |
| [`ThemeSection.tsx`](../components/settings/ThemeSection.tsx) | 다크 모드 토글 |
| `ProfileSection`, `SettingsSection`, `SettingToggleRow`, `ToggleSwitch` | 설정 화면 공통 UI |

---

## 6. API 함수 (`lib/api/`)

모두 `apiClient`(→ `/api/proxy`)를 쓴다. 예외는 로컬 프로그램용 `detector.ts`, `blockAgent.ts`.

| 파일 | 백엔드 서비스 | 주요 엔드포인트 |
|---|---|---|
| [`auth.ts`](../lib/api/auth.ts) | auth-service (Next `/api/auth/*` 경유) | OAuth URL, 토큰 교환, 로그아웃 |
| [`users.ts`](../lib/api/users.ts) | user-service | `/users/me`(GET/PATCH), `/users/{id}`, `/users/search` |
| [`friends.ts`](../lib/api/friends.ts) | user-service | `/friends`, `/friends/requests`, 수락/거절/삭제 |
| [`plans.ts`](../lib/api/plans.ts) | calendar-service | `/calendar/events` CRUD |
| [`sessions.ts`](../lib/api/sessions.ts) | session-service | `/sessions` 시작·일시정지·재개·종료·조회 |
| [`dashboard.ts`](../lib/api/dashboard.ts) | execution / dashboard-service | `/executions`, `/dashboard/*`, `/streaks`, `/badges` |
| [`cv.ts`](../lib/api/cv.ts) | ai-service (CV) | `/ai/cv/sessions/{id}/events`, `/ai/cv/sessions/{id}/summary`, `/ai/cv/users/{id}/summary` |
| [`feedback.ts`](../lib/api/feedback.ts) | ai-service (LLM) | `/ai/llm/feedback`(히스토리), `/schedule`, `/daily`, `/session/{id}` |
| [`rooms.ts`](../lib/api/rooms.ts) | room-service | `/rooms` 목록·생성·조회·삭제, join, messages, invites |
| [`blockRules.ts`](../lib/api/blockRules.ts) | block-service | `/block-rules` CRUD |
| [`detector.ts`](../lib/api/detector.ts) | 로컬 감지 헬퍼 | `/detector/health`, `/start`, `/frame`, `/token`, `/stop` |
| [`blockAgent.ts`](../lib/api/blockAgent.ts) | 로컬 웹 차단 에이전트 | `127.0.0.1:39281` `/start`, `/stop`, `/status` |

각 파일은 백엔드 응답(snake_case)을 `types/`의 프론트 타입(camelCase)으로 변환한다.
백엔드에 없는 필드(일정 목표 시간·우선순위, 방 아이콘, 프로필 이메일 등)는 파일 상단 `⚠️` 주석에 적힌 방식으로 보정한다.

---

## 7. 실시간 연결

| 연결 | 훅 | 주소 | 인증 |
|---|---|---|---|
| 스터디룸 채팅·입퇴장 | `useRoomSocket` | `NEXT_PUBLIC_WS_URL` 또는 `wss://<host>/ws` + `/rooms/{id}/ws` | `?token=` |
| 화상 통화·화면 공유 | `useVideoCall` | join 응답의 `livekit_url` | LiveKit `join_token` |
| CV 스트림 (PR #28) | `useCvStream` | `NEXT_PUBLIC_CV_WS_URL` 또는 `wss://<host>` + `/ws/cv/sessions/{id}/stream` | `?token=` (4001 = 만료) |
| 졸음·딴짓 감지 | `useDetector` | `/detector/*` → `127.0.0.1:8765` | 헬퍼에 액세스 토큰 전달(1분마다 갱신) |
| 웹 차단 | `useBlockAgent` | `127.0.0.1:39281` | 에이전트에 액세스 토큰 전달 |

배포 서버(`https://jolgsm.https.gsmsv.site`)의 Caddy 경로:
`/backend/*` → gateway, `/ws/rooms/*` → room-service, 그 외 → frontend.
**`/ws/cv/*` → ai-service는 아직 없음** (백엔드 추가 필요, `backend-ai-issues.md` 5번).

---

## 8. 환경 변수 (`.env.local`, 커밋 금지)

| 변수 | 쓰는 곳 | 기본값 |
|---|---|---|
| `BACKEND_URL` | Next 서버 → gateway | 없으면 `https://<host>/backend` (localhost면 http) |
| `NEXT_PUBLIC_WS_URL` | 스터디룸 WebSocket | 없으면 `wss://<host>/ws` |
| `NEXT_PUBLIC_CV_WS_URL` | CV 스트림 | 없으면 `wss://<host>` (로컬 예: `ws://localhost:8005`) |
| `DETECTOR_URL` | `/detector/*` rewrite | `http://127.0.0.1:8765` |
| `NEXT_PUBLIC_DETECTOR_URL` | 감지 헬퍼 직접 주소 | `/detector` |
| `NEXT_PUBLIC_BLOCK_AGENT_URL` | 웹 차단 에이전트 | `http://127.0.0.1:39281` |

DataGSM `client_secret`은 백엔드 `.env`에만 둔다. 프론트에는 넣지 않는다.

---

## 9. 감지 헬퍼 (`detector-helper/`)

ai_dp(develop-2)의 YOLOv8 감지 모듈을 그대로 import해서 쓰는 로컬 Python 서버.
브라우저가 보낸 웹캠 JPEG를 판정하고, 확정된 이벤트를 사용자 토큰으로 백엔드 `POST /ai/cv/sessions/{id}/events`에 저장한다.
카메라는 브라우저가 쓰고 있으므로 헬퍼는 카메라를 직접 열지 않는다. 실행 방법은 [`detector-helper/README.md`](../detector-helper/README.md).

---

## 10. 정리가 필요한 부분

| 위치 | 내용 |
|---|---|
| [`components/page.tsx`](../components/page.tsx), [`hooks/useAiFeedback.ts`](../hooks/useAiFeedback.ts), [`hooks/useExecutionRate.ts`](../hooks/useExecutionRate.ts) | 빈 파일 — 지워도 됨 |
| [`ParticipantTile.tsx`](../components/room/ParticipantTile.tsx), [`[roomId]/page.tsx`](../app/study-room/[roomId]/page.tsx) 상단 주석 | "다른 참가자 영상은 자리표시자"라고 적혀 있지만 지금은 LiveKit으로 실제 영상이 나옴 (주석만 옛날 내용) |
| [`VoiceChannelSidebar.tsx`](../components/room/VoiceChannelSidebar.tsx) 주석 | "실제 음성 기능 없음" — LiveKit 음성은 `ParticipantTile`에서 재생됨 |
| 설정의 CV 감지·알림 토글 | 저장 API가 없어 새로고침하면 초기화 |
| 프로필 공개 범위, 이메일 | 백엔드 필드 없음 |
| 친구 온라인 표시 | 백엔드 `current_room_id`가 항상 null이라 전부 오프라인 |

백엔드/AI 쪽 문제(세션 일시정지 500, llm-agent 오류, CORS, 배포 Caddy CV 경로 등)는 [`backend-ai-issues.md`](./backend-ai-issues.md) 참고.
