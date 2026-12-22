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

import base64
import json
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
from detection_ai.label_convert import EYE_CLOSED, MOUTH_OPEN  # noqa: E402

WEIGHTS = Path(
    os.environ.get("DETECTION_WEIGHTS", DETECTION_AI_DIR / "runs" / "detect" / "train_full" / "weights" / "best.pt")
)
BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:8000").rstrip("/")
SEND_TIMEOUT_SECONDS = 10.0
# 바운딩박스를 그린 프레임을 ai-service 의 CV 스트림(ingest)으로 보내면 브라우저가 구독해서 보여 준다.
# 비워 두면(STREAM_WS_BASE="") 스트림 전송을 끈다.
STREAM_WS_BASE = os.environ.get("STREAM_WS_BASE", "wss://jolgsm.https.gsmsv.site").rstrip("/")
STREAM_JPEG_QUALITY = 60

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
    frame_q: "queue.Queue[dict]" = field(default_factory=lambda: queue.Queue(maxsize=1))  # 최신 1장만
    stream_thread: threading.Thread | None = None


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


def _stream_loop(session: SessionState) -> None:
    """이 세션의 박스 프레임을 ai-service ingest WebSocket 으로 보낸다. 끊기면 다시 연결한다."""
    try:
        import websocket  # websocket-client
    except ImportError:
        log.warning("websocket-client 가 없어 박스 프레임 전송을 끕니다")
        return
    url = f"{STREAM_WS_BASE}/ws/cv/sessions/{session.session_id}/stream/ingest"
    ws = None
    while session.running:
        try:
            payload = session.frame_q.get(timeout=1.0)
        except queue.Empty:
            continue
        try:
            if ws is None:
                ws = websocket.create_connection(
                    url, header=[f"Authorization: Bearer {session.access_token}"], timeout=5
                )
                log.info("박스 프레임 스트림 연결: session=%s", session.session_id)
            ws.send(json.dumps(payload))
        except Exception as e:  # noqa: BLE001 — 스트림 실패는 감지 자체에 영향이 없어야 한다
            log.warning("박스 프레임 전송 실패(재연결 예정): %s", e)
            try:
                if ws is not None:
                    ws.close()
            except Exception:  # noqa: BLE001
                pass
            ws = None
            time.sleep(2)
    try:
        if ws is not None:
            ws.close()
    except Exception:  # noqa: BLE001
        pass


def _ensure_stream(session: SessionState) -> None:
    # state_lock 을 잡은 채로 부른다
    if STREAM_WS_BASE and (session.stream_thread is None or not session.stream_thread.is_alive()):
        session.stream_thread = threading.Thread(target=_stream_loop, args=(session,), daemon=True)
        session.stream_thread.start()


# 박스 색(BGR): 기본은 초록, 눈 감음·하품(입 벌림)은 빨강
BOX_GREEN = (80, 200, 60)
BOX_RED = (40, 40, 230)
ALERT_CLASSES = {EYE_CLOSED, MOUTH_OPEN}
LABEL_FONT = cv2.FONT_HERSHEY_SIMPLEX
LABEL_SCALE = 0.4  # YOLO 기본 plot()보다 작은 글씨
LABEL_THICKNESS = 1
BOX_THICKNESS = 2


def _draw_boxes(result) -> np.ndarray:
    """YOLO 기본 plot() 대신 직접 그림 — 색(초록/빨강)과 라벨 글씨 크기를 정하기 위해."""
    image = result.orig_img.copy()
    boxes = result.boxes
    if boxes is None or len(boxes) == 0:
        return image
    names = result.names
    width = image.shape[1]
    for xyxy, cls, conf in zip(boxes.xyxy.int().tolist(), boxes.cls.int().tolist(), boxes.conf.tolist()):
        x1, y1, x2, y2 = xyxy
        color = BOX_RED if cls in ALERT_CLASSES else BOX_GREEN
        cv2.rectangle(image, (x1, y1), (x2, y2), color, BOX_THICKNESS)

        label = f"{names.get(cls, cls)} {conf:.2f}"
        (tw, th), baseline = cv2.getTextSize(label, LABEL_FONT, LABEL_SCALE, LABEL_THICKNESS)
        # 라벨은 박스 위에 붙이고, 화면 위쪽 끝이면 박스 안쪽으로
        top = y1 - th - baseline - 4 if y1 - th - baseline - 4 >= 0 else y1
        left = min(max(x1, 0), max(width - tw - 4, 0))
        cv2.rectangle(image, (left, top), (left + tw + 4, top + th + baseline + 4), color, -1)
        cv2.putText(
            image, label, (left + 2, top + th + 2), LABEL_FONT, LABEL_SCALE, (255, 255, 255), LABEL_THICKNESS, cv2.LINE_AA
        )
    return image


def _queue_annotated(session: SessionState, result, status: dict) -> None:
    if not STREAM_WS_BASE:
        return
    try:
        annotated = _draw_boxes(result)  # 바운딩박스가 그려진 BGR 이미지
        ok, buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, STREAM_JPEG_QUALITY])
        if not ok:
            return
        active = status.get("active") or []
        state = "drowsy" if "drowsy" in active else "distraction" if "distraction" in active else "normal"
        payload = {
            "session_id": session.session_id,
            "frame": base64.b64encode(buf).decode(),
            "status": state,
            "perclos": status.get("perclos", 0),
        }
        if session.frame_q.full():
            try:
                session.frame_q.get_nowait()
            except queue.Empty:
                pass
        session.frame_q.put_nowait(payload)
    except Exception as e:  # noqa: BLE001
        log.warning("박스 프레임 생성 실패: %s", e)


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
        _ensure_stream(session)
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
    # 브라우저는 웹캠을 거울 모드(좌우 반전)로 보여 줌 → 박스를 그리기 전에 같은 방향으로 뒤집어 두면
    # AI 분석 화면도 거울 방향이면서 라벨 글자는 똑바로 보임 (CSS로 뒤집으면 글자까지 뒤집힘)
    # 모델 클래스(얼굴/눈 뜸·감음/입 벌림/휴대폰/담배)에 좌우 구분이 없어서 판정 결과는 그대로
    image = cv2.flip(image, 1)
    session = _get_session(request)
    with state_lock:
        if not session.running:
            raise HTTPException(status_code=409, detail="감지가 시작되지 않았습니다")
    obs, result = detector.detect(image)
    with state_lock:
        if session.running:
            _record(session, session.events.update(obs))
        status = _status(session)
        running = session.running
    if running:
        _queue_annotated(session, result, status)
    return status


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
