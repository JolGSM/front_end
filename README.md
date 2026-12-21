<div align="center">

# 🎨 JolGSM · Front-end

**공부 세션, 스터디룸, AI 피드백을 한 화면에서 — JolGSM 웹 클라이언트**

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![LiveKit](https://img.shields.io/badge/LiveKit-000000?style=for-the-badge&logo=livekit&logoColor=white)

[🚀 대시보드 바로가기](https://jolgsm.https.gsmsv.site/dashboard) · [🏠 JolGSM 조직](https://github.com/JolGSM) · [⚙️ Back-end](https://github.com/JolGSM/back_end) · [🤖 AI](https://github.com/JolGSM/ai_dp)

</div>

---

## ✨ 소개

JolGSM 프론트엔드는 학생이 **공부 세션을 시작하고, 친구와 스터디룸에서 함께 공부하고, AI에게 하루 피드백을 받는** 경험을 제공하는 Next.js 앱입니다.

> 배포된 화면은 👉 **[jolgsm.https.gsmsv.site/dashboard](https://jolgsm.https.gsmsv.site/dashboard)** 에서 볼 수 있어요.

## 🖥️ 주요 화면

| 경로 | 설명 |
| --- | --- |
| `/login` `/signup` | OAuth(PKCE) 로그인과 회원가입 |
| `/dashboard` | 오늘의 일정, 세션 시작, AI 일일 인사이트 |
| `/calendar` | 일정 관리 |
| `/session` | 공부 세션 진행 (시작, 일시정지, 재개, 종료) |
| `/study-room` | 화상 스터디룸과 실시간 채팅 |
| `/feedback` | AI 피드백 히스토리 |
| `/stats` `/achievements` | 학습 통계, 스트릭, 뱃지 |
| `/friends` `/profile` `/settings` | 친구, 프로필, 설정 |

## 🏗️ 구조

```text
컴포넌트 → hooks/use*.ts (React Query) → lib/api/*.ts → lib/api/client.ts → gateway
```

- 모든 REST 요청은 `apiClient()` 한 곳을 지나며, 응답 봉투를 벗기고 `Authorization` 헤더를 붙입니다.
- 액세스 토큰이 만료되면 자동으로 갱신한 뒤 원래 요청을 한 번만 재시도합니다.
- 스터디룸 채팅은 WebSocket, 화상 통화는 LiveKit을 사용합니다.

연동 현황과 남은 작업은 [FRONTEND_INTEGRATION.md](./FRONTEND_INTEGRATION.md) 에 정리되어 있습니다.

## 🚀 시작하기

```bash
# 의존성 설치
npm install

# 환경 변수 준비
cp .env.local.example .env.local

# 개발 서버 실행
npm run dev
```

[http://localhost:3000](http://localhost:3000) 에서 확인하세요.

### 환경 변수

| 변수 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | REST API 베이스 주소 (게이트웨이) |
| `NEXT_PUBLIC_WS_URL` | 스터디룸 채팅 WebSocket 베이스 주소 |

### 스크립트

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드 결과 실행 |
| `npm run lint` | ESLint 검사 |

## 📁 폴더 구조

```text
front_end
├── app/          # 페이지 (App Router)
├── components/   # UI 컴포넌트
├── hooks/        # React Query 및 소켓 훅
├── lib/          # API 클라이언트, 유틸
├── types/        # 공용 타입
├── public/       # 정적 파일
└── docs/         # 문서
```

## 🔗 함께 보기

| 레포 | 설명 |
| --- | --- |
| [back_end](https://github.com/JolGSM/back_end) | 마이크로서비스 백엔드 |
| [ai_dp](https://github.com/JolGSM/ai_dp) | 졸음 및 딴짓 감지, LLM 피드백 에이전트 |
| [대시보드](https://jolgsm.https.gsmsv.site/dashboard) | 실제 서비스 화면 |

---

<div align="center">

Made with ☕ by **JolGSM** · [대시보드 열기](https://jolgsm.https.gsmsv.site/dashboard)

</div>
