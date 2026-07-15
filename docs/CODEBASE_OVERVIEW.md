# JolGSM 프론트엔드 코드 전체 정리

`jolgsm/` 폴더 안에 지금까지 만든 코드 전체를 기능별로 정리한 문서. 백엔드 연동 상태(실제 연동 vs 목업, 필드명
추정 목록)는 이미 [`FRONTEND_INTEGRATION.md`](../FRONTEND_INTEGRATION.md)에 자세히 있으니 여기서는 중복하지
않고, **화면/컴포넌트 구조와 각 파일이 하는 일**을 중심으로 정리한다.

---

## 1. 기술 스택 & 전역 구조

- **Next.js 16 (App Router, Turbopack)**, React 19, TypeScript, Tailwind CSS v4(CSS-first 설정), TanStack Query v5
- 다크 모드: `app/globals.css`의 `@custom-variant dark (&:where(.dark, .dark *));`로 클래스 기반 전환
- 라우팅: `app/**/page.tsx` 파일 하나가 URL 하나. 동적 세그먼트는 `study-room/[roomId]`뿐

### 전역 파일

| 파일 | 역할 |
|---|---|
| [`app/layout.tsx`](../app/layout.tsx) | 루트 레이아웃. `<body>`를 감싸고, React가 뜨기 전에 `localStorage`의 다크모드 값을 먼저 읽어 `<html>`에 `.dark`를 붙이는 인라인 스크립트로 라이트→다크 깜빡임(FOUC)을 막음 |
| [`app/providers.tsx`](../app/providers.tsx) | `ThemeProvider`와 TanStack Query의 `QueryClientProvider`를 합쳐서 내려줌 |
| [`app/theme-provider.tsx`](../app/theme-provider.tsx) | 다크 모드 컨텍스트(`useTheme`). `<html>`에 `.dark` 클래스를 토글하고 `localStorage`에 저장 |
| [`app/globals.css`](../app/globals.css) | Tailwind import, 다크모드 커스텀 variant, 카메라 권한 화면의 `camera-gate-pulse` 애니메이션 keyframes |
| [`app/page.tsx`](../app/page.tsx) | **비어있음** — `/`(루트) 접속 시 500 에러. 이 프로젝트 전부터 있던 무관한 이슈로, 로그인 후 `/dashboard`로 보내는 실제 랜딩 로직이 아직 없음 |

### 공통(common) 컴포넌트

| 파일 | 역할 |
|---|---|
| [`components/common/Header.tsx`](../components/common/Header.tsx) | 좌측 사이드바 내비게이션(이름은 Header). 대시보드/캘린더/학습 세션/통계/성취/스터디룸/피드백/친구/프로필 + 하단 고정 설정 링크 |
| [`components/common/Logo.tsx`](../components/common/Logo.tsx) | `public/JolGSM_logo_transparent.png` 이미지 로고. `next/link`로 감싸서 클릭하면 `/dashboard`로 이동 |
| [`components/common/EyeIcon.tsx`](../components/common/EyeIcon.tsx) | 비밀번호 보이기/숨기기 토글용 눈 모양 SVG 아이콘 (열린 눈 / 사선 그은 눈) |
| [`components/common/Loading.tsx`](../components/common/Loading.tsx) | 로딩 상태 공통 문구 컴포넌트 |
| [`components/common/Empty.tsx`](../components/common/Empty.tsx) | 데이터 없음/에러 상태 공통 문구 컴포넌트 |

---

## 2. 인증(로그인)

DataGSM OAuth 2.0 + PKCE 흐름. 실제 연동됨.

| 파일 | 역할 |
|---|---|
| [`app/login/page.tsx`](../app/login/page.tsx) | "DataGSM으로 로그인" 버튼 → `startOAuthLogin()` 호출 |
| [`app/callback/page.tsx`](../app/callback/page.tsx) | DataGSM이 돌려주는 `?code=`를 받아 `completeOAuthLogin()` 호출 후 `/dashboard`로 이동 |
| [`app/signup/page.tsx`](../app/signup/page.tsx) | 별도 화면 없이 `/login`으로 즉시 리다이렉트 (OAuth 하나로 로그인/가입 통합) |
| [`lib/api/auth.ts`](../lib/api/auth.ts) | `startOAuthLogin`(URL 발급+이동), `completeOAuthLogin`(code 교환), `logout` |
| [`lib/auth/token-storage.ts`](../lib/auth/token-storage.ts) | `access_token`/`refresh_token`을 `sessionStorage`에 저장·조회·삭제 |
| [`lib/api/client.ts`](../lib/api/client.ts) | 모든 API 요청이 거치는 공통 `apiClient()`. 토큰 자동 첨부, `{success,data}` 봉투 해석, 401(`AUTH_TOKEN_INVALID`) 시 `/auth/refresh` 자동 재시도(1회, 동시요청은 하나로 합침) |
| [`types/auth.ts`](../types/auth.ts), [`types/api.ts`](../types/api.ts) | OAuth 응답 타입, 공통 응답 봉투 타입 + `ApiError` |

설정 페이지의 "로그아웃" 버튼도 `lib/api/auth.ts`의 `logout()`을 실제로 호출한다.

---

## 3. 대시보드 (`/dashboard`)

| 파일 | 역할 |
|---|---|
| [`app/dashboard/page.tsx`](../app/dashboard/page.tsx) | 조립만 담당. 상단 인사말+"세션 시작" 버튼(→ 실제로 `/session` 이동), 통계 카드, 실행률 차트+오늘 일정, AI 인사이트 |
| [`components/dashboard/SessionStatsCard.tsx`](../components/dashboard/SessionStatsCard.tsx) | 오늘 실행률/오늘 공부시간/주간 실행률/평균 집중률 4칸 요약 카드 |
| [`components/dashboard/ExecutionRateChart.tsx`](../components/dashboard/ExecutionRateChart.tsx) | 주간 실행률 막대 차트 |
| [`components/dashboard/TodayScheduleStatusCard.tsx`](../components/dashboard/TodayScheduleStatusCard.tsx) | 오늘 일정 상태 리스트(완료/진행중/예정) |
| [`components/dashboard/AiFeedbackCard.tsx`](../components/dashboard/AiFeedbackCard.tsx) | AI 인사이트 한 줄 카드 |

⚠️ "세션 시작" 버튼 이동만 실제 동작이고, 나머지 수치는 전부 정적 목업(`/dashboard/*` 응답 스키마 미확정). `hooks/useExecutionRate.ts`, `hooks/useAiFeedback.ts`는 아직 **빈 파일**(스텁)로, 실제 연동 시 이 훅들을 채우고 페이지에서 목업 상수를 걷어내면 된다.

---

## 4. 캘린더 (`/calendar`)

캘린더 도메인은 GET/PATCH/DELETE까지 전부 실제 연동됨(목업 배열 없음).

| 파일 | 역할 |
|---|---|
| [`app/calendar/page.tsx`](../app/calendar/page.tsx) | 조립 담당. 선택 날짜는 `new Date()` 기준 오늘로 초기화(하드코딩 아님). 달력 격자 + 오늘의 일정 패널 + 일정 등록/수정 모달 상태 관리 |
| [`components/calendar/CalendarGrid.tsx`](../components/calendar/CalendarGrid.tsx) | 월 뷰 달력. fetch 없이 날짜 계산만 하고, 선택된 날짜(초록 원)와 일정 있는 날짜(점)만 표시 |
| [`components/calendar/TodaySchedulePanel.tsx`](../components/calendar/TodaySchedulePanel.tsx) | 선택한 날짜의 일정 목록 + 로딩/에러 상태(이 패널 안에서만) + 수정/삭제 버튼 |
| [`components/calendar/PlanForm.tsx`](../components/calendar/PlanForm.tsx) | 일정 등록/수정 모달 폼(활동명, 시작·종료시간 12시간제, 목표시간, 중요도) |
| `components/calendar/PlanList.tsx`, `PlanFeedbackCard.tsx` | **빈 파일** — 아직 내용 없는 스텁 |
| [`hooks/usePlans.ts`](../hooks/usePlans.ts) | TanStack Query 훅: `usePlansByDate`, `useCreatePlan`, `useUpdatePlan`, `useDeletePlan` |
| [`lib/api/plans.ts`](../lib/api/plans.ts) | `/calendar/events` CRUD. 백엔드엔 없는 `targetDuration`/`priority`는 프론트에서만 관리(조회 시 시간차로 역산) |
| [`lib/utils/date.ts`](../lib/utils/date.ts) | 날짜 포맷 유틸(`formatDateLabel`, `toDateString`, `formatDuration`, `toIsoDateTime`, 12↔24시간 변환, `formatElapsedTime`) |

---

## 5. 학습 세션 (`/session`, `/session/summary`)

세션 시작/일시정지/재개/종료가 실제 `session-service`에 연동됨. 카메라는 [`useCameraDetection`](useCameraDetection.md) 훅 참고.

| 파일 | 역할 |
|---|---|
| [`app/session/page.tsx`](../app/session/page.tsx) | `isPrepared` 상태로 준비 화면 ↔ 실제 세션 화면 전환. "세션 시작" 버튼을 눌러야 그때 `startSession()` API 호출 + 타이머 시작 |
| [`components/session/SessionPrepare.tsx`](../components/session/SessionPrepare.tsx) | 세션 시작 전 준비 화면 — 활동 선택(캘린더 일정 목업 2개) + 기기 상태 확인(카메라 미리보기는 실제, 얼굴인식/조명/웹차단 체크리스트는 목업) |
| [`components/session/SessionControls.tsx`](../components/session/SessionControls.tsx) | 상단 바: 제목/목표시간/카메라 상태/세션 종료 버튼 |
| [`components/session/ActivityTimer.tsx`](../components/session/ActivityTimer.tsx) | 중앙 타이머 + 일시정지 토글 + CV 감지 카운트(항상 0, 실제 감지 모델 없음) |
| [`components/session/CameraMonitor.tsx`](../components/session/CameraMonitor.tsx) | 드래그 이동/모서리로 크기 조절 가능한 떠있는 웹캠 미리보기 박스 |
| [`app/session/summary/page.tsx`](../app/session/summary/page.tsx) → [`components/session/SessionSummary.tsx`](../components/session/SessionSummary.tsx) | 세션 종료 후 요약. **총 세션 시간만 실제 값**이고 나머지(집중률/졸음·딴짓 감지/타임라인/AI 피드백 텍스트)는 `/ai/cv/*`, `/ai/llm/*` 응답 스키마 미확정으로 정적 목업 |
| [`hooks/useSessionTimer.ts`](../hooks/useSessionTimer.ts) | 로컬 타이머(경과시간은 일시정지 중 멈춤, 총 시간은 계속 흐름) |
| [`lib/api/sessions.ts`](../lib/api/sessions.ts) | `startSession`/`pauseSession`/`resumeSession`/`endSession` |

---

## 6. 스터디룸 (`/study-room`, `/study-room/[roomId]`)

가장 복잡한 기능. 화상은 로컬 webcam 미리보기만 있고 실제 WebRTC/SFU 연동은 없음(다른 참가자 영상은 자리표시자).

### 로비 (`/study-room`)

| 파일 | 역할 |
|---|---|
| [`app/study-room/page.tsx`](../app/study-room/page.tsx) | 참여 중인 룸/공개 룸 목록 + 우측 미리보기 패널 + 룸 생성 모달 + 비밀번호 모달 상태 관리. `fetchRooms()` 실패 시 목업으로 조용히 대체 |
| [`components/room/RoomSidebar.tsx`](../components/room/RoomSidebar.tsx) | 좌측 룸 목록(검색, 참여 중/공개 구분), "+"로 생성 모달 열기 |
| [`components/room/RoomPreviewPanel.tsx`](../components/room/RoomPreviewPanel.tsx) | 선택한 룸 상세(아이콘, 참가자 미리보기, 입장방식/카메라/최대인원) + "룸 입장하기". **정원(9명) 가득 차면 버튼 비활성화 + 경고문구** |
| [`components/room/CreateRoomModal.tsx`](../components/room/CreateRoomModal.tsx) | 룸 만들기 폼 — 이름/아이콘(이미지 업로드)/소개/공개설정/최대인원(9명 초과 시 경고+제출 막음)/비공개 시 비밀번호(보이기 토글)/친구 초대/카메라 필수/집중 상태 공유 |
| [`components/room/RoomIconPicker.tsx`](../components/room/RoomIconPicker.tsx) | 룸 아이콘 이미지 업로드(파일 선택 → data URL, 2MB 제한). 이모지 그리드가 아니라 실제 이미지 파일 업로드 방식 |
| [`components/room/RoomIconDisplay.tsx`](../components/room/RoomIconDisplay.tsx) | 아이콘이 이미지(data URL)면 `<img>`, 아니면 이모지 텍스트로 렌더링하는 공용 컴포넌트 |
| [`components/room/RoomPasswordModal.tsx`](../components/room/RoomPasswordModal.tsx) | 비공개 룸 입장 시 비밀번호 확인 모달(보이기 토글, 오류 메시지) |

### 실제 입장 화면 (`/study-room/[roomId]`)

| 파일 | 역할 |
|---|---|
| [`app/study-room/[roomId]/room-context.tsx`](../app/study-room/%5BroomId%5D/room-context.tsx) | 룸 세션 상태(웹캠, 소켓, 전체화면 토글, 카메라 권한 단계)를 한 곳에서 관리하는 컨텍스트. `isFocusMode`는 React state가 아니라 URL 쿼리(`?focus=1`)로 관리(레이아웃이 리마운트돼도 값이 안정적이도록) |
| [`app/study-room/[roomId]/layout.tsx`](../app/study-room/%5BroomId%5D/layout.tsx) | 카메라 권한이 `pending`이면 `CameraPermissionGate`만 전체 화면으로 보여줌. 권한 결정 후엔 좌측(전체화면 여부에 따라 `Header` ↔ `VoiceChannelSidebar`) + 가운데 콘텐츠 + 우측 `ChatPanel` 레이아웃 |
| [`app/study-room/[roomId]/page.tsx`](../app/study-room/%5BroomId%5D/page.tsx) | 가운데 콘텐츠(방 제목+컨트롤 + 카메라 그리드)만 담당 |
| [`components/room/CameraPermissionGate.tsx`](../components/room/CameraPermissionGate.tsx) | 카메라 접근 전 커스텀 안내 화면. "카메라 허용하기"를 눌러야 그때 실제 `getUserMedia` 요청이 뜸. 가운데 원은 `app/globals.css`의 `camera-gate-pulse` 애니메이션으로 마우스와 무관하게 저절로 커졌다 작아짐 |
| [`components/room/RoomHeader.tsx`](../components/room/RoomHeader.tsx) | 룸 이름/참가자 수/전체화면 토글/나가기 |
| [`components/room/ParticipantGrid.tsx`](../components/room/ParticipantGrid.tsx) | 참가자 수에 따라 열 개수가 늘어나는 갤러리 그리드(1→2×2→3×3→4×4→5×5) |
| [`components/room/ParticipantTile.tsx`](../components/room/ParticipantTile.tsx) | 참가자 한 명의 타일. 본인만 실제 webcam, 나머지는 자리표시자(닉네임 이니셜) |
| [`components/room/VoiceChannelSidebar.tsx`](../components/room/VoiceChannelSidebar.tsx) | 전체화면 모드 좌측 패널(Discord 스타일). 현재 채널(아이콘+이름), 참가자 목록, 다른 채널 목록(정원 초과 시 "가득 참" 표시+경고) |
| [`components/room/ChatPanel.tsx`](../components/room/ChatPanel.tsx) | 우측 실시간 채팅 패널 |
| [`hooks/useRoomSocket.ts`](../hooks/useRoomSocket.ts) | room-service WebSocket 직결(`{type, ...}` 메시지 형식). `chat:receive`/`room:user_joined`/`room:user_left` 처리 |
| [`hooks/useCameraDetection.ts`](../hooks/useCameraDetection.ts) | [별도 문서](useCameraDetection.md) 참고 |
| [`lib/api/rooms.ts`](../lib/api/rooms.ts) | `fetchRooms`/`fetchRoom`/`createRoom`/`joinRoom`/`fetchRoomMessages` |
| [`lib/mock/rooms.mock.ts`](../lib/mock/rooms.mock.ts) | 로비 목업 룸 8개 + 비공개 룸 비밀번호 목업 + **`setRoomIconOverride`/`getRoomIconOverride`**(방금 만든 방의 아이콘을 세션 동안 기억해서, 로비→실제 룸 화면 이동해도 같은 아이콘이 보이게 하는 보정 저장소) |
| [`types/room.ts`](../types/room.ts) | `RoomSummary`/`RoomPreview`/`RoomCreateInput`/`Participant`/`ChatMessage` + `MAX_ROOM_PARTICIPANTS = 9` 상수 |

**최대 인원 9명 규칙**: 방 만들 때 9명 초과 입력 시 경고+제출 차단, 입장 시(로비 미리보기 패널/전체화면 다른 채널 목록) 정원이 찬 방은 경고 문구 + 입장 버튼 비활성화. 실제로는 백엔드가 정원을 검증해야 하는 로직이라, 프론트의 이 체크는 UX상 보조 경고일 뿐 최종 검증은 아님.

---

## 7. 통계 (`/stats`)

| 파일 | 역할 |
|---|---|
| [`app/stats/page.tsx`](../app/stats/page.tsx) | "활동별 통계"/"패턴 분석" 두 화면을 화살표(‹ ›)로 넘겨보는 캐러셀 |
| [`components/stats/ActivityStatsView.tsx`](../components/stats/ActivityStatsView.tsx) | 과목별 세션수/시간/졸음·딴짓/실행률 — 카테고리 색상은 고정 순서(emerald/blue/violet/amber/pink) |
| [`components/stats/PatternAnalysisView.tsx`](../components/stats/PatternAnalysisView.tsx) | 시간대별 졸음/딴짓 히트맵 + 요일별 실행률 + 30일 추이(순수 SVG 라인/영역 차트) |
| [`lib/mock/stats.mock.ts`](../lib/mock/stats.mock.ts) | 전부 목업 — `/dashboard/activity-stats`, `/dashboard/pattern`, `/executions` 응답 스키마 미확정으로 연동 보류 |
| [`types/stats.ts`](../types/stats.ts) | `ActivityStat`/`TimeBucketFrequency`/`WeekdayExecutionRate`/`TrendPoint` |

---

## 8. AI 피드백 (`/feedback`)

| 파일 | 역할 |
|---|---|
| [`app/feedback/page.tsx`](../app/feedback/page.tsx) | 사전/세션/일일 피드백 필터 + 목록. `fetchFeedbackHistory()` 실패 시 목업으로 대체 |
| [`components/feedback/FeedbackCard.tsx`](../components/feedback/FeedbackCard.tsx) | 피드백 카드 하나(유형 뱃지+날짜+제목+내용) |
| [`lib/api/feedback.ts`](../lib/api/feedback.ts) | `GET /ai/llm/feedback` 실제 연동(필드명 추정) |
| [`types/feedback.ts`](../types/feedback.ts) | `Feedback`, `FeedbackType`('사전'\|'세션'\|'일일') |

---

## 9. 성취 (`/achievements`)

| 파일 | 역할 |
|---|---|
| [`app/achievements/page.tsx`](../app/achievements/page.tsx) | 연속 학습 스트릭(실제값) + 획득한 뱃지 8개(이모지) |
| [`components/achievements/StreakHeroCard.tsx`](../components/achievements/StreakHeroCard.tsx) | 🔥 스트릭 일수 + 이번 주 요일별 완료 현황 |
| [`components/achievements/BadgeGrid.tsx`](../components/achievements/BadgeGrid.tsx) | 뱃지 카드 그리드. `earned:false`인 뱃지는 `grayscale + opacity-40`으로 흐리게 |
| [`lib/mock/achievements.mock.ts`](../lib/mock/achievements.mock.ts) | `MOCK_BADGES`(8개, earned 플래그 포함), 최고 기록, 요일별 완료 — **프로필 페이지의 "대표 뱃지"도 이 파일의 `earned:true` 뱃지를 그대로 가져다 씀** (두 화면 데이터 출처 통일) |
| [`types/achievement.ts`](../types/achievement.ts) | `AchievementBadge`, `WeekdayStreakDay` |

연속 학습일(`streakDays`)만 `GET /streaks`로 실제 연동, 나머지(최고 기록/요일별/뱃지 목록)는 응답 스키마 미확정으로 목업.

---

## 10. 프로필 (`/profile`) & 친구 (`/friends`)

| 파일 | 역할 |
|---|---|
| [`app/profile/page.tsx`](../app/profile/page.tsx) | 내 정보(실제), 통계(목업), 대표 뱃지(성취 페이지와 데이터 공유), 친구 목록(실제) |
| [`components/profile/ProfileHeader.tsx`](../components/profile/ProfileHeader.tsx) | 아바타/이름/이메일/연속학습일 + "프로필 편집" 버튼 |
| [`components/profile/ProfileEditModal.tsx`](../components/profile/ProfileEditModal.tsx) | 닉네임/한줄소개/공개범위 수정 모달 |
| [`components/profile/ProfileStatsRow.tsx`](../components/profile/ProfileStatsRow.tsx) | 주간 실행률/누적시간/뱃지수/친구수 4칸 |
| [`components/profile/BadgeShowcase.tsx`](../components/profile/BadgeShowcase.tsx) | 대표 뱃지 가로 나열 |
| [`components/profile/FriendsList.tsx`](../components/profile/FriendsList.tsx) | 친구 목록 미리보기 + "전체보기" |
| [`app/friends/page.tsx`](../app/friends/page.tsx) | 닉네임 검색(디바운스 300ms) + 친구 요청 보내기/받은 요청 수락·거절 |
| [`components/friends/FriendSearchResultCard.tsx`](../components/friends/FriendSearchResultCard.tsx), [`FriendRequestCard.tsx`](../components/friends/FriendRequestCard.tsx) | 검색 결과 카드 / 받은 요청 카드 |
| [`lib/api/users.ts`](../lib/api/users.ts) | `fetchMyProfile`/`updateMyProfile`/`searchUsersByNickname`/`fetchStreakDays` |
| [`lib/api/friends.ts`](../lib/api/friends.ts) | `sendFriendRequest`/`fetchReceivedFriendRequests`/`accept`/`reject`/`fetchFriends`/`removeFriend` |
| [`types/profile.ts`](../types/profile.ts), [`types/friends.ts`](../types/friends.ts) | 프로필/친구 도메인 타입 |

프로필 조회/수정, 친구 검색/요청/수락/거절, 스트릭 전부 실제 연동(단, 응답 필드명은 추정치). 통계 4칸 중 뱃지수/친구수만 실제(뱃지 목록 길이, 친구 배열 길이)이고 나머지 두 개(주간실행률/누적시간)는 목업.

---

## 11. 설정 (`/settings`)

| 파일 | 역할 |
|---|---|
| [`app/settings/page.tsx`](../app/settings/page.tsx) | 프로필 카드(실제) + 웹 차단 + CV 감지 설정 + 알림 + 다크모드 + 로그아웃(실제) |
| [`components/settings/ProfileSection.tsx`](../components/settings/ProfileSection.tsx) | 아바타 이니셜 + 이름/이메일 카드 |
| [`components/settings/WebBlockSection.tsx`](../components/settings/WebBlockSection.tsx) | 세션 중 차단할 URL 목록 관리(추가/삭제) — 로컬 상태만, 백엔드 저장 API 없음 |
| [`components/settings/SettingsSection.tsx`](../components/settings/SettingsSection.tsx) | 섹션 래퍼(제목+설명+헤더 액션 슬롯) |
| [`components/settings/SettingToggleRow.tsx`](../components/settings/SettingToggleRow.tsx) | 라벨+설명+토글 한 줄 |
| [`components/settings/ToggleSwitch.tsx`](../components/settings/ToggleSwitch.tsx) | on/off 스위치(off=흰 배경+회색 테두리, on=초록) |
| [`components/settings/ThemeSection.tsx`](../components/settings/ThemeSection.tsx) | 다크모드 토글 — 유일하게 실제로 동작(`useTheme`) |

CV 감지/알림/웹 차단은 전부 저장 API가 없어 로컬 상태로만 동작(새로고침하면 초기값으로 돌아감). 다크모드와 프로필 이름/이메일, 로그아웃만 실제.

---

## 12. 아직 비어있는 파일 (스텁)

아래는 파일은 만들어져 있지만 내용이 없는 것들 — 이름으로 봐서 앞으로 채워질 자리:

- `hooks/useExecutionRate.ts`
- `hooks/useAiFeedback.ts`
- `components/calendar/PlanList.tsx`
- `components/calendar/PlanFeedbackCard.tsx`
- `components/page.tsx` — `app/` 밖에 있어서 실제 라우트로 인식되지 않는 위치. 라우트로 쓰려면 `app/` 아래로 옮겨야 함

---

## 13. 실제 연동 vs 목업 한눈에 보기

| 완전히 실제 연동 | 부분 실제(핵심 값만) | 완전 목업 |
|---|---|---|
| 인증(OAuth/refresh/logout) | 대시보드("세션 시작" 버튼만) | 대시보드 통계/차트/AI 인사이트 |
| 캘린더 CRUD | 세션 요약(총 시간만) | 세션 요약 상세(집중률/타임라인/AI 피드백) |
| 세션 시작/일시정지/재개/종료 | 프로필 통계(뱃지수/친구수만) | 프로필 통계(실행률/누적시간) |
| 화상룸 목록/생성/입장/채팅내역/소켓 | 성취(스트릭 일수만) | 성취(최고기록/요일별/뱃지 목록) |
| AI 피드백 히스토리 | | 통계 페이지 전체 |
| 프로필 조회/수정/검색 | | 세션 준비 화면의 활동 목록/기기 체크리스트 |
| 친구 요청/수락/거절/목록 | | 설정의 CV감지/알림/웹차단 |
| 스트릭 일수(`GET /streaks`) | | |

자세한 필드명 추정 목록과 백엔드 연동 아키텍처는 [`FRONTEND_INTEGRATION.md`](../FRONTEND_INTEGRATION.md) 참고.
