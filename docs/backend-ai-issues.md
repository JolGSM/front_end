# 백엔드·AI 저장소 쪽에서 고쳐야 할 문제 (프론트 연동 중 발견)

프론트에서는 고칠 수 없어 각 저장소 담당자에게 전달이 필요한 내용입니다. 모두 로컬에서 직접 실행해 재현했습니다.

## 1. ai_dp `develop-1` llm-agent — 실행 불가 + 백엔드와 응답 형식 불일치

1. `src/llm_agent/auth.py`: FastAPI에 없는 `HTTPAuthCredentials`를 import해서 **서버가 시작되지 않음** (ImportError).
   → `HTTPAuthorizationCredentials`로 변경.
2. `src/llm_agent/routers/generate.py`: `{"content": ...}`로 응답하는데, back_end `ai-service/app/clients/ai_client.py`는
   `response.json()["data"]["content"]`를 읽어서 **AI 피드백 생성이 항상 500**.
   → 공통 응답 형식 `{"success": true, "data": {"content": ...}}`로 감싸거나, ai_client를 `["content"]`로 맞출 것.

아래 수정을 적용한 복사본으로 프론트 → 백엔드 → llm-agent → Ollama 전체 흐름(일정·세션·하루 피드백)이 동작하는 것을 확인했습니다.

```diff
diff -ruN --strip-trailing-cr src/llm_agent/auth.py src/llm_agent/auth.py
--- a/llm-agent/src/llm_agent/auth.py	2026-12-21 09:36:02.329433700 +0900
+++ b/llm-agent/src/llm_agent/auth.py	2026-12-21 09:41:23.038850000 +0900
@@ -1,7 +1,7 @@
 import logging
 
 from fastapi import Depends
-from fastapi.security import HTTPBearer, HTTPAuthCredentials
+from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
 from jose import JWTError, jwt
 
 from .config import settings
@@ -11,7 +11,7 @@
 security = HTTPBearer()
 
 
-async def verify_token(credentials: HTTPAuthCredentials = Depends(security)) -> dict:
+async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
     """Verify JWT token from Authorization header."""
     token = credentials.credentials
 
diff -ruN --strip-trailing-cr src/llm_agent/routers/generate.py src/llm_agent/routers/generate.py
--- a/llm-agent/src/llm_agent/routers/generate.py	2026-12-21 09:36:02.335830600 +0900
+++ b/llm-agent/src/llm_agent/routers/generate.py	2026-12-21 09:41:23.150435200 +0900
@@ -4,16 +4,16 @@
 from ..ollama_client import get_ollama_client
 from ..prompt_builder import build_prompts
 from ..response_parser import parse_response
-from ..schemas import GenerateRequest, GenerateResponse
+from ..schemas import GenerateRequest
 
 router = APIRouter(prefix="/llm", tags=["llm"])
 
 
-@router.post("/generate", response_model=GenerateResponse, status_code=status.HTTP_200_OK)
+@router.post("/generate", status_code=status.HTTP_200_OK)
 async def generate_feedback(
     request: GenerateRequest,
     user_data: dict = Depends(verify_token),
-) -> GenerateResponse:
+) -> dict:
     """
     Generate LLM feedback using Ollama.
 
@@ -32,4 +32,5 @@
     # Parse and structure response
     content = parse_response(request.feedback_type, raw_response)
 
-    return GenerateResponse(content=content)
+    # back_end ai-service(ai_client.py)는 response.json()["data"]["content"]를 읽으므로 공통 응답 형식으로 감쌈
+    return {"success": True, "data": {"content": content}}
```

참고: back_end ai_client 타임아웃이 30초인데 llm-agent의 Ollama 타임아웃은 120초입니다. GPU 없이 7.8B 모델을 쓰면 30초를 넘겨 실패할 수 있습니다.

## 2. back_end session-service — 세션 일시정지·종료가 500

`app/services/session_service.py`에서 `datetime.now(timezone.utc) - session.started_at`을 계산하는데,
DB에서 읽은 `started_at`은 시간대가 없는(naive) 값이라 `TypeError`가 납니다. MySQL DATETIME도 시간대를 저장하지 않으므로
docker 환경에서도 같은 문제가 날 가능성이 높습니다. 이 때문에 세션이 '종료'되지 않아 스트릭·뱃지·실행률 완료 수도 0으로 나옵니다.

```python
started = session.started_at
if started.tzinfo is None:
    started = started.replace(tzinfo=timezone.utc)
elapsed = int((now - started).total_seconds())
```

## 3. ai_dp detection-ai — 백엔드에 이벤트를 보낼 수 없는 인증 방식

- develop-1 `event_sender.py`는 `BACKEND_API_KEY`를 Bearer로 보내지만, back_end ai-service는 **사용자 JWT**만 받아서 401.
- develop-1에는 모델 파일(`model_checkpoints/best.pt`)이 커밋되어 있지 않음.
- 프론트는 develop-2 모델 + 로컬 헬퍼(`detector-helper/`)로 연결했고, 헬퍼가 로그인한 사용자의 토큰으로 이벤트를 보냅니다.

## 4. back_end gateway — 브라우저 직접 호출 불가

CORS 미들웨어와 OPTIONS 라우트가 없어 브라우저 preflight가 405로 실패합니다.
프론트는 Next rewrites(`/backend/*`)로 우회 중이며, gateway에 `CORSMiddleware`를 추가하면 직접 호출도 가능해집니다.
WebSocket은 gateway가 중계하지 않아 room-service(:8007)에 직접 연결합니다.
