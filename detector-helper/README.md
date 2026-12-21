# detector-helper — 졸음·딴짓 감지 로컬 헬퍼

학습 세션 화면이 웹캠 프레임을 이 서버로 보내면, [ai_dp](https://github.com/JolGSM/ai_dp) `develop-2` 브랜치의
`detection-ai` 모델(YOLOv8)과 판정 로직을 **수정 없이** 그대로 써서 졸음·딴짓을 감지하고,
확정된 이벤트를 백엔드 `POST /ai/cv/sessions/{session_id}/events`에 로그인한 사용자의 토큰으로 저장합니다.

```
브라우저(세션 화면) ──JPEG 프레임(초당 최대 4장)──▶ /detector/* (Next 프록시) ──▶ 이 서버 :8765
                                                                       │ YOLOv8 + 시간 규칙 판정
                                                                       ▼
                                                    백엔드 gateway :8000 /ai/cv/sessions/{id}/events
```

- 카메라는 브라우저가 쓰고 있으므로 이 서버는 웹캠을 직접 열지 않습니다 (Windows에서 웹캠 동시 사용 충돌 방지).
- 서버가 꺼져 있으면 세션 화면은 "감지 AI 꺼짐"으로 표시하고 감지 없이 진행합니다.

## 실행

```bash
# 1. ai_dp develop-2 받기 (모델 파일 best.pt 포함)
git clone -b develop-2 https://github.com/JolGSM/ai_dp

# 2. 의존성 (GPU가 없으면 CPU용 torch)
python -m venv .venv
.venv\Scripts\pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
.venv\Scripts\pip install -r requirements.txt

# 3. 실행
set DETECTION_AI_DIR=C:\경로\ai_dp\detection-ai
set BACKEND_URL=http://localhost:8000
.venv\Scripts\python server.py
```

> Windows에서 torch 설치가 "No such file or directory ... LICENSE" 로 실패하면 경로가 너무 긴 것입니다.
> 가상환경을 `C:\Users\<이름>\.detvenv` 처럼 짧은 경로에 만들거나 Windows 긴 경로 지원을 켜세요.

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `DETECTION_AI_DIR` | (필수) | ai_dp develop-2의 `detection-ai` 폴더 |
| `DETECTION_WEIGHTS` | `{DETECTION_AI_DIR}/runs/detect/train_full/weights/best.pt` | YOLO 가중치 |
| `BACKEND_URL` | `http://localhost:8000` | 백엔드 gateway |
| `DETECTOR_PORT` | `8765` | 이 서버 포트 (프론트 `.env.local`의 `DETECTOR_URL`과 맞출 것) |

## API (프론트 `lib/api/detector.ts`가 사용)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/health` | 실행 여부 |
| POST | `/start` | `{session_id, access_token}` — 감지 시작. 같은 세션이면 누적 횟수 유지(일시정지 후 재개) |
| POST | `/frame` | 본문 `image/jpeg` — 프레임 판정, 현재 상태 반환 |
| POST | `/token` | `{access_token}` — 재발급된 토큰 전달 (프론트가 1분마다 호출) |
| POST | `/stop` | 진행 중 이벤트 확정 + 백엔드 전송 완료까지 대기 |
| GET | `/status` | 현재 상태 |

판정 규칙(ai_dp `temporal.py`): 눈 감김 1.5초·하품 2.5초·PERCLOS 40% 이상 → 졸음 / 얼굴 미검출 3초·휴대폰 2초 → 딴짓,
조건이 3초간 사라지면 이벤트 종료.
