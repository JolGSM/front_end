# JolGSM 프론트 연동 1차 정리

> 작성일: 2026-12-21
> 대상 저장소: 프론트(`jolgsm`) · 백엔드 [JolGSM/back_end](https://github.com/JolGSM/back_end) · AI [JolGSM/ai_dp](https://github.com/JolGSM/ai_dp)
> 범위: 목업 데이터 제거 → 백엔드 API 연결 → DataGSM 로그인 점검 → AI(LLM 피드백·졸음/딴짓 감지) 연결

---

## 1. 한눈에 보기

| 항목 | 상태 | 비고 |
|---|---|---|
| 목업 데이터 제거 | ✅ 완료 | `lib/mock/` 삭제, 페이지 안 하드코딩 값 제거 |
| 백엔드 연결 | ✅ 완료 | gateway `:8000`, Next 프록시 `/backend/*` 경유 |
| DataGSM 로그인 | ❌ 키 없음 | 코드는 실제 DataGSM과 일치 확인, 클라이언트 키 등록 필요 |
| AI 피드백 (LLM) | ⚠️ 프론트 완료 | ai_dp llm-agent 버그 2건 수정 전까지 실제 동작 안 함 |
| 졸음·딴짓 감지 | ✅ 연결 완료 | 로컬 헬퍼 서버 방식, 실제 얼굴로는 미검증 |

---

## 2. 전체 구조

```
                         ┌──────────────────────────────┐
 브라우저 (localhost:3000) │ Next.js 프론트                 │
                         └─┬───────────┬──────────────┬─┘
            /backend/*     │           │ /detector/*  │ WebSocket (채팅)
       (Next rewrites)     │           │              │
                           ▼           ▼              ▼
                  gateway :8000   감지 헬퍼 :8765   room-service :8007
                       │          (detector-helper)
                       │               │ 이벤트 저장 (사용자 토큰)
                       ▼               ▼
        auth / calendar / session / execution / dashboard /
        block / room / school / user / ai-service
                                         │
                                         ▼
                              llm-agent :8011 (ai_dp develop-1)
                                         │
                                         ▼
                                   Ollama :11434
```

- **브라우저는 백엔드를 직접 부르지 않습니다.** gateway에 CORS 설정·OPTIONS 처리가 없어 preflight가 405로 실패하기 때문에,
  같은 출처의 `/backend/*`로 요청하면 Next 서버가 gateway로 전달합니다. ([next.config.ts](../next.config.ts))
- **WebSocket(스터디룸 채팅)** 은 gateway가 중계하지 않아 room-service(`:8007`)에 직접 연결합니다.
- **감지 헬퍼**도 `/detector/*` 프록시로 부릅니다.

---

## 3. 작업 내용

### 3-1. 목업 데이터 제거
- `lib/mock/achievements.mock.ts`, `rooms.mock.ts`, `stats.mock.ts` 삭제
- 대시보드·피드백·세션 요약·세션 준비 등 페이지 안에 직접 넣어둔 목업 값 제거
- 서버 연결 실패 시 가짜 데이터로 대체하던 로직 제거 (가짜 방 생성, 비밀번호 `1234` 우회 입장 등)
- 데이터가 없을 때는 "아직 ~가 없습니다" 같은 빈 상태 문구로 표시
- 목업 파일 안에 섞여 있던 실사용 코드(방 아이콘 저장)는 [lib/utils/room-icon.ts](../lib/utils/room-icon.ts)로 이동

### 3-2. 백엔드 API 연결
백엔드 실제 코드(라우터·스키마)를 기준으로 `lib/api/`를 맞췄습니다.

| 파일 | 연결한 백엔드 |
|---|---|
| [client.ts](../lib/api/client.ts) | 공통: 토큰 첨부, `{success,data}` 파싱, FastAPI `{detail}` 에러 처리, 401 시 토큰 자동 재발급(동시 요청도 1회만) |
| [auth.ts](../lib/api/auth.ts) | `/auth/oauth/url`, `/auth/oauth/callback`, `/auth/refresh`, `/auth/logout` |
| [plans.ts](../lib/api/plans.ts) | `/calendar/events` CRUD |
| [sessions.ts](../lib/api/sessions.ts) | `/sessions` 시작·일시정지·재개·종료·조회 |
| [cv.ts](../lib/api/cv.ts) | `/ai/cv/...` 감지 이벤트 기록·세션/사용자 통계 |
| [feedback.ts](../lib/api/feedback.ts) | `/ai/llm/feedback/...` 일정·세션·하루 피드백, 히스토리 |
| [dashboard.ts](../lib/api/dashboard.ts) | `/executions`, `/dashboard/*`, `/streaks`, `/badges` |
| [blockRules.ts](../lib/api/blockRules.ts) | `/block-rules` CRUD |
| [rooms.ts](../lib/api/rooms.ts) | `/rooms` 목록·생성·입장·채팅 내역·초대 |
| [users.ts](../lib/api/users.ts) / [friends.ts](../lib/api/friends.ts) | `/users/*`, `/friends/*` |
| [school.ts](../lib/api/school.ts) | `/school/meals`, `/school/timetable` (화면은 아직 없음) |
| [useRoomSocket.ts](../hooks/useRoomSocket.ts) | `ws://.../rooms/{id}/ws?token=` 채팅·입장·퇴장·방 종료 |

**백엔드 실제 동작에 맞춰 고친 점**
- 경로 prefix `/api/v1` 제거 (gateway는 `/auth`, `/calendar` … 루트에 있음)
- OAuth 콜백 경로 `/auth/callback` 추가 (백엔드 redirect_uri 기본값과 일치) → [app/auth/callback](../app/auth/callback/page.tsx)
- 방 초대는 WebSocket으로 방에 접속한 사람만 보낼 수 있음 → 방 생성 후 바로 입장하고, WS 연결 뒤에 초대 전송
- 입장 API가 화상 키 미설정으로 503(`ROOM_VIDEO_UNAVAILABLE`)을 주면 비밀번호 검증은 통과한 상태이므로 입장 허용
- WebSocket 연결 거부는 close code가 오지 않음(accept 전에 닫힘) → "열리기 전에 닫힘"을 연결 실패로 안내

**화면별 연결 내용**
- 대시보드: 이름, 오늘 일정, 오늘 실행률, 주간 리포트(차트·공부 시간), 집중률(CV 기반 계산), 최근 AI 인사이트
- 통계: 활동 통계, 패턴 요약, 이번 주 요일별 실행률, 최근 4주 추이
- 성취/프로필: 스트릭(현재·최고), 뱃지, 주간 실행률, 누적 공부 시간, 친구 목록
- 세션: 오늘 일정을 활동으로 선택, 409(진행 중 세션) 시 기존 세션 이어쓰기, 요약 화면에 실제 공부 시간·CV 통계·AI 피드백
- 스터디룸: 방 목록·생성·비밀번호 입장, 받은 초대, 실시간 채팅
- 설정: 웹 차단 URL 등록·삭제·켜기/끄기

### 3-3. DataGSM 로그인
- [datagsm-server](https://github.com/themoment-team/datagsm-server) 코드와 운영 서버 설정(`/.well-known/openid-configuration`)을
  백엔드 `auth-service`와 대조 → 로그인·토큰·사용자 정보 주소, 요청·응답 필드, PKCE(S256) 모두 일치
- 운영 서버에 가짜 값으로 요청해 정상 응답(401/400) 확인
- **두 저장소 어디에도 클라이언트 키가 없어 실제 로그인은 아직 불가**

### 3-4. AI 피드백 (ai_dp `develop-1` llm-agent)
- 백엔드 `ai-service`가 `llm-agent(:8011) POST /llm/generate`를 호출하는 구조
- 프론트에 생성 버튼 추가 (기존엔 피드백을 만들 방법이 없었음)
  - 대시보드 "오늘 종합 피드백 받기" → [AiFeedbackCard.tsx](../components/dashboard/AiFeedbackCard.tsx)
  - 캘린더 "AI 일정 피드백" → [PlanFeedbackCard.tsx](../components/calendar/PlanFeedbackCard.tsx)
  - 세션 요약 화면은 세션 피드백을 자동 조회
  - 실패 시 사유 표시 (AI 서버 미설정 / 연결 실패·응답 지연)
- LLM 생성은 수십 초 걸릴 수 있어 화면 진입 시 자동 호출하지 않고 버튼을 눌렀을 때만 요청

### 3-5. 졸음·딴짓 감지 (ai_dp `develop-2` detection-ai)
- detection-ai는 브라우저가 아닌 별도 Python 프로그램이라, 프론트 저장소에 로컬 헬퍼 서버 [detector-helper/](../detector-helper/README.md)를 만듦
  - ai_dp 코드(YOLOv8 모델 + 시간 규칙 판정)를 **수정 없이 import**해서 사용
- **브라우저가 웹캠 프레임(JPEG, 초당 최대 4장)을 헬퍼로 보내는 방식**
  (Windows에서 두 프로그램이 같은 웹캠을 동시에 열면 실패하는 경우가 많아 헬퍼가 카메라를 직접 열지 않음)
- 헬퍼가 이벤트를 확정하면 로그인한 사용자의 토큰으로 백엔드에 저장, 토큰은 1분마다 갱신해 전달
- 세션 종료 직전에 진행 중 이벤트까지 저장한 뒤 세션을 끝냄 → 요약 화면 통계에 반영
- 세션 화면: 졸음·딴짓 횟수 실시간 표시, "졸음이 감지되고 있어요" 등 상태 문구
- 세션 준비 화면: "감지 AI 연결됨 / 꺼짐" 표시, 헬퍼가 꺼져 있으면 감지 없이 진행
- 관련 파일: [lib/api/detector.ts](../lib/api/detector.ts), [hooks/useDetector.ts](../hooks/useDetector.ts)

판정 규칙(ai_dp `temporal.py`): 눈 감김 1.5초·하품 2.5초·PERCLOS 40% 이상 → 졸음 / 얼굴 미검출 3초·휴대폰 2초 → 딴짓

---

## 4. 실행 방법

### 4-1. 프론트 설정 (`.env.local`)
```
BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8007
DETECTOR_URL=http://127.0.0.1:8765
```
예시: [.env.local.example](../.env.local.example)

### 4-2. 백엔드
```bash
cd back_end
docker compose up        # gateway :8000, room-service :8007 등
```
`auth-service/.env`에 DataGSM 키(`DATAGSM_CLIENT_ID`, `DATAGSM_CLIENT_SECRET`, `DATAGSM_REDIRECT_URI`)가 있어야 로그인됩니다.

### 4-3. AI
- **llm-agent** (ai_dp `develop-1`): Ollama + `exaone3.5:7.8b` 필요, `:8011`로 실행. 아래 5-2의 버그 수정 필요.
- **감지 헬퍼**: [detector-helper/README.md](../detector-helper/README.md) 참고
  ```bash
  set DETECTION_AI_DIR=C:\경로\ai_dp\detection-ai   # develop-2 브랜치
  set BACKEND_URL=http://localhost:8000
  python detector-helper/server.py
  ```

---

## 5. 남은 문제

### 5-1. 프론트에서 처리할 것
| # | 내용 | 비고 |
|---|---|---|
| 1 | ~~`app/page.tsx`가 빈 파일이라 `next build` 실패~~ | ✅ 해결: 로그인 상태면 `/dashboard`, 아니면 `/login`으로 이동 |
| 2 | 백엔드에 없는 입력값: 프로필 공개 범위, 방 아이콘·소개·카메라 필수·최대 인원, 일정 우선순위·목표 시간 | 입력칸 제거 또는 백엔드 필드 추가 결정 필요 |
| 3 | 동작 없는 버튼: 세션 요약 "피드백 저장", 설정의 CV 감지·알림 토글 | |
| 4 | 급식·시간표 API만 있고 화면 없음, 학년·반 정보 출처 미정 | |
| 5 | 대시보드 "N개 중 M개 완료"의 M은 실제로 '그날 종료된 세션 수'(백엔드 계산 방식) | 문구 수정 권장 |
| 6 | ~~lint 에러 3개~~ | ✅ 해결 (`callback`, `friends`, `theme-provider`) |
| 8 | ~~일정 추가·수정·삭제 실패 시 화면에 아무 표시 없음~~ | ✅ 해결: 실패 사유 알림 (로그인 필요 / 서버 연결 실패 / 시간 오류) |
| 7 | 브라우저에서 화면을 직접 띄워 확인하지 않음 | API·연결은 테스트 완료 |

### 5-2. 백엔드·AI 저장소에서 고쳐야 할 것
자세한 내용과 수정 코드: [backend-ai-issues.md](./backend-ai-issues.md)

| 저장소 | 문제 | 영향 |
|---|---|---|
| ai_dp develop-1 llm-agent | `auth.py`가 없는 `HTTPAuthCredentials`를 import | 서버가 시작되지 않음 |
| ai_dp develop-1 llm-agent | 응답이 `{content}`인데 백엔드는 `{data:{content}}`를 읽음 | AI 피드백 생성이 항상 500 |
| back_end session-service | 시간대 있는/없는 datetime 뺄셈 `TypeError` | 세션 일시정지·종료 500 → 스트릭·뱃지·실행률 0 |
| ai_dp detection-ai | 사용자 토큰 대신 API 키로 전송 (백엔드가 401로 거부), develop-1엔 모델 파일 없음 | 프론트는 헬퍼로 우회 |
| back_end gateway | CORS·OPTIONS 미지원, WebSocket 미중계 | 프론트는 프록시로 우회 |
| back_end user-service | `current_room_id`가 항상 null | 친구 온라인 표시 불가 |

### 5-3. 외부 준비가 필요한 것
- **DataGSM 앱 등록**: [datagsm.kr](https://datagsm.kr)에서 클라이언트 발급, redirect URI `http://localhost:3000/auth/callback` 등록,
  학생 정보 읽기 권한(`student_read`) 허용
- **Ollama 서버**: GPU 없이 7.8B 모델을 쓰면 백엔드 타임아웃(30초)을 넘길 수 있음

---

## 6. 테스트 결과

Docker가 꺼져 있어 백엔드 서비스 11개를 Python + SQLite로 로컬 실행하고, 프론트의 실제 `lib/api` 함수로
Next 프록시 → gateway → 각 서비스 경로를 그대로 거쳐 테스트했습니다.

| 테스트 | 결과 | 범위 |
|---|---|---|
| 백엔드 연결 | 25/27 통과 | 토큰 재발급, 프로필·친구, 일정, 세션, CV, 대시보드·스트릭·뱃지, 차단 URL, 스터디룸·WebSocket 채팅. 1건은 세션 종료 백엔드 버그 확인용, 1건은 그 버그 때문에 건너뜀 |
| AI 연결 | 11/11 통과 | 일정·하루·세션 피드백 생성(수정 2건 적용한 llm-agent 복사본 + 가짜 Ollama), 감지 헬퍼 시작·프레임 판정·이벤트 저장·CV 통계 반영·재시작 시 누적 유지 |
| 타입 검사 / lint / 빌드 | 모두 통과 | 에러 0개 |

**검증하지 못한 것**
- 실제 DataGSM 로그인 (키 없음)
- 실제 Ollama 모델 응답 (설치하지 않음)
- 실제 얼굴로 졸음 감지, 브라우저의 프레임 캡처 (이 PC에 웹캠 없음 — 얼굴 없는 이미지로 딴짓 감지만 확인)
- 브라우저 화면 동작

---

## 7. 변경 파일

**새 파일**
- `app/auth/callback/page.tsx` — OAuth 콜백 경로
- `detector-helper/` — 감지 헬퍼 서버(`server.py`, `requirements.txt`, `README.md`)
- `hooks/useDetector.ts`
- `lib/api/blockRules.ts`, `cv.ts`, `dashboard.ts`, `detector.ts`, `school.ts`
- `lib/utils/pending-invites.ts`, `room-icon.ts`
- `docs/backend-ai-issues.md`, `docs/INTEGRATION_ROUND1.md`

**삭제**
- `lib/mock/achievements.mock.ts`, `rooms.mock.ts`, `stats.mock.ts`

**수정**
- 설정: `next.config.ts`
- API·타입: `lib/api/client.ts`, `feedback.ts`, `friends.ts`, `plans.ts`, `rooms.ts`, `sessions.ts`, `users.ts`,
  `lib/utils/date.ts`, `types/api.ts`, `friends.ts`, `profile.ts`, `room.ts`, `session.ts`
- 훅: `hooks/useCameraDetection.ts`, `useRoomSocket.ts`
- 페이지: `app/achievements`, `calendar`, `dashboard`, `feedback`, `friends`, `profile`, `session`, `session/summary`,
  `stats`, `study-room`, `study-room/[roomId]/layout.tsx`, `room-context.tsx`
- 컴포넌트: `calendar/PlanFeedbackCard`, `TodaySchedulePanel`, `dashboard/AiFeedbackCard`, `SessionStatsCard`,
  `TodayScheduleStatusCard`, `friends/FriendSearchResultCard`, `profile/BadgeShowcase`, `room/RoomPreviewPanel`,
  `VoiceChannelSidebar`, `session/SessionPrepare`, `SessionSummary`, `settings/WebBlockSection`,
  `stats/ActivityStatsView`, `PatternAnalysisView`

> 아직 커밋하지 않은 상태입니다. `.env.local`은 `.gitignore`(`.env*`)에 의해 커밋되지 않으며, `.env.local.example`도 같은 규칙에 걸려 있어 공유하려면 예외 처리가 필요합니다.
