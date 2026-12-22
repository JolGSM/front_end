"""JolGSM 졸음·딴짓 감지 로컬 헬퍼 서버.

ai_dp(develop-2)의 detection-ai 감지 모듈을 수정 없이 import해서 쓴다.
- 브라우저(학습 세션 화면)가 웹캠 프레임(JPEG)을 POST /frame 으로 보내면
  PartDetector(YOLOv8) → EventDetector(시간 규칙)로 판정하고,
- 이벤트가 확정되면 백엔드 POST /ai/cv/sessions/{session_id}/events 로 사용자 토큰을 붙여 전송한다.

카메라는 브라우저가 이미 쓰고 있으므로 이 서버는 카메라를 직접 열지 않는다
(Windows에서 두 프로그램이 같은 웹캠을 동시에 열면 실패하는 경우가 많음).

환경변수:
- DETECTION_AI_DIR   ai_dp 저장소 develop-2 브랜치의 detection-ai 폴더 경로 (필수)
- DETECTION_WEIGHTS  YOLO 가중치 경로 (기본: {DETECTION_AI_DIR}/runs/detect/train_full/weights/best.pt)
- BACKEND_URL        백엔드 gateway 주소 (기본: http://localhost:8000)
- DETECTOR_PORT      이 서버 포트 (기본: 8765)
"""

from __future__ import annotations

import logging
import os
import queue
import sys
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import httpx
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO, format="%(asctime)s [detector] %(message)s")
log = logging.getLogger("detector")

DETECTION_AI_DIR = Path(os.environ.get("DETECTION_AI_DIR", "")).expanduser()
if not (DETECTION_AI_DIR / "src" / "detection_ai").is_dir():
    raise SystemExit(
        "DETECTION_AI_DIR 환경변수에 ai_dp(develop-2)의 detection-ai 폴더 경로를 지정하세요. "
        f"(현재 값: '{DETECTION_AI_DIR}')"
    )
sys.path.insert(0, str(DETECTION_AI_DIR / "src"))

from detection_ai.detector import PartDetector  # noqa: E402  (ai_dp 코드, 수정 없이 사용)
from detection_ai.temporal import DetectionEvent, EventDetector  # noqa: E402

WEIGHTS = Path(
    os.environ.get("DETECTION_WEIGHTS", DETECTION_AI_DIR / "runs" / "detect" / "train_full" / "weights" / "best.pt")
)
BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:8000").rstrip("/")
SEND_TIMEOUT_SECONDS = 10.0

log.info("모델 로딩: %s", WEIGHTS)
detector = PartDetector(str(WEIGHTS))
detector.detect(np.zeros((480, 640, 3), dtype=np.uint8))  # 첫 추론 지연을 서버 시작 시점으로 당김
log.info("모델 준비 완료, 백엔드: %s", BACKEND_URL)


SESSION_HEADER = "X-Detector-Session"
IDLE_SESSION_SECONDS = 30 * 60  # 오래 쓰이지 않은 세션 상태는 정리한다


@dataclass
class SessionState:
    session_id: str
    access_token: str
    events: EventDetector = field(default_factory=EventDetector)
    drowsy_count: int = 0
    distraction_count: int = 0
    sent_count: int = 0
    failed_count: int = 0
    last_error: str | None = None
    running: bool = True
    pending: int = 0  # 아직 백엔드로 전송 중인 이벤트 수 (이 세션 것만 기다리려고)
    last_seen: float = field(default_factory=time.monotonic)


state_lock = threading.Lock()
# 세션 ID → 상태. 여러 사용자가 동시에 써도 서로의 프레임·토큰·카운터가 섞이지 않는다.
states: dict[str, SessionState] = {}
pending_done = threading.Condition(state_lock)


def _prune_locked() -> None:
    now = time.monotonic()
    for sid in [k for k, v in states.items() if not v.running and v.pending == 0 and now - v.last_seen > IDLE_SESSION_SECONDS]:
        del states[sid]


def _get_session(request: Request) -> SessionState:
    """요청이 가리키는 세션을 찾는다. 헤더가 없으면 세션이 하나뿐일 때만 그 세션(로컬 단독 실행 호환)."""
    sid = request.headers.get(SESSION_HEADER)
    with state_lock:
        if sid:
            session = states.get(sid)
        elif len(states) == 1:
            session = next(iter(states.values()))
        else:
            session = None
        if session is None:
            raise HTTPException(status_code=409, detail="감지가 시작되지 않았습니다")
        session.last_seen = time.monotonic()
        return session


# 프레임 처리 응답이 백엔드 전송 때문에 늦어지지 않도록 전송은 별도 스레드에서 처리
send_queue: "queue.Queue[tuple[SessionState, DetectionEvent]]" = queue.Queue()


def _sender_loop() -> None:
    while True:
        session, event = send_queue.get()
        try:
            res = httpx.post(
                f"{BACKEND_URL}/ai/cv/sessions/{session.session_id}/events",
                json={
                    "event_type": event.event_type,
                    "start_time": event.start_time.isoformat(),
                    "end_time": event.end_time.isoformat(),
                },
                headers={"Authorization": f"Bearer {session.access_token}"},
                timeout=SEND_TIMEOUT_SECONDS,
            )
            res.raise_for_status()
            session.sent_count += 1
            log.info("이벤트 전송: session=%s %s", session.session_id, event.event_type)
        except httpx.HTTPError as e:
            session.failed_count += 1
            detail = getattr(getattr(e, "response", None), "text", "") or str(e)
            session.last_error = f"이벤트 전송 실패: {detail[:200]}"
            log.warning("%s", session.last_error)
        finally:
            with pending_done:
                session.pending -= 1
                pending_done.notify_all()
            send_queue.task_done()


threading.Thread(target=_sender_loop, daemon=True).start()


def _record(session: SessionState, events: list[DetectionEvent]) -> None:
    # state_lock 을 잡은 채로 부른다
    for event in events:
        if event.event_type == "drowsy":
            session.drowsy_count += 1
        else:
            session.distraction_count += 1
        session.pending += 1
        send_queue.put((session, event))


def _status(session: SessionState | None) -> dict:
    if session is None:
        return {"running": False}
    return {
        "running": session.running,
        "session_id": session.session_id,
        "active": session.events.active_event_types,
        "perclos": round(session.events.perclos, 3),
        "drowsy_count": session.drowsy_count,
        "distraction_count": session.distraction_count,
        "sent_count": session.sent_count,
        "failed_count": session.failed_count,
        "last_error": session.last_error,
    }


app = FastAPI(title="JolGSM Detector Helper")


class StartRequest(BaseModel):
    session_id: str
    access_token: str


class TokenRequest(BaseModel):
    access_token: str


@app.get("/health")
def health() -> dict:
    return {"ok": True, "weights": str(WEIGHTS), "backend_url": BACKEND_URL}


@app.post("/start")
def start(req: StartRequest) -> dict:
    """감지 시작. 같은 세션으로 다시 부르면(일시정지 후 재개) 누적 횟수를 유지한다."""
    with state_lock:
        _prune_locked()
        session = states.get(req.session_id)
        if session is not None:
            session.access_token = req.access_token
            session.events = EventDetector()
            session.running = True
            session.last_seen = time.monotonic()
        else:
            session = states[req.session_id] = SessionState(session_id=req.session_id, access_token=req.access_token)
        return _status(session)


@app.post("/token")
def update_token(req: TokenRequest, request: Request) -> dict:
    """세션이 길어져 액세스 토큰이 재발급되면 프론트가 새 토큰을 넘겨준다."""
    session = _get_session(request)
    with state_lock:
        session.access_token = req.access_token
        return _status(session)


@app.post("/frame")
async def frame(request: Request) -> dict:
    """JPEG 프레임 1장을 판정한다. 본문은 image/jpeg 바이트."""
    body = await request.body()
    image = cv2.imdecode(np.frombuffer(body, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="JPEG 이미지를 해석할 수 없습니다")
    session = _get_session(request)
    with state_lock:
        if not session.running:
            raise HTTPException(status_code=409, detail="감지가 시작되지 않았습니다")
    obs, _ = detector.detect(image)
    with state_lock:
        if session.running:
            _record(session, session.events.update(obs))
        return _status(session)


@app.post("/stop")
def stop(request: Request) -> dict:
    """감지 종료(일시정지 포함). 진행 중이던 이벤트를 확정하고 이 세션의 전송이 끝날 때까지 기다린다."""
    try:
        session = _get_session(request)
    except HTTPException:
        return {"running": False}
    with state_lock:
        if session.running:
            _record(session, session.events.flush())
            session.running = False
        deadline = time.monotonic() + SEND_TIMEOUT_SECONDS * 2
        while session.pending > 0 and time.monotonic() < deadline:
            pending_done.wait(timeout=1.0)
        return _status(session)


@app.get("/status")
def status(request: Request) -> dict:
    try:
        session = _get_session(request)
    except HTTPException:
        return {"running": False}
    with state_lock:
        return _status(session)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("DETECTOR_PORT", "8765")))
