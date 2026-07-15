# `useCameraDetection` 훅 정리

파일: [`hooks/useCameraDetection.ts`](../hooks/useCameraDetection.ts)

웹캠에 연결해서 사용자 자신의 모습을 `<video>` 엘리먼트로 미리보기해주는 훅. 학습 세션 화면(`/session`)과
스터디룸(`/study-room/[roomId]`) 두 곳에서 "내 카메라 화면"을 띄우는 데 공통으로 쓰인다.

> ⚠️ 이름은 "Detection"이지만 졸음/딴짓 등 실제 감지(CV) 로직은 들어있지 않다. 여기서는 순수하게
> `getUserMedia`로 카메라 스트림을 받아서 `<video>`에 연결해주는 것까지만 담당하고, 감지는 AI-CV 서비스
> 연동이 되면 별도로 붙여야 하는 영역이다.

---

## 시그니처

```ts
function useCameraDetection(enabled = true): {
  videoRef: VideoRefCallback;
  isCameraOn: boolean;
  error: string | null;
}

type VideoRefCallback = (node: HTMLVideoElement | null) => void;
```

### 파라미터

| 이름 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | `false`면 `getUserMedia`를 아예 호출하지 않는다. 브라우저의 카메라 권한 프롬프트 자체가 뜨지 않는다는 뜻. |

### 반환값

| 이름 | 타입 | 설명 |
|---|---|---|
| `videoRef` | `VideoRefCallback` | `<video ref={videoRef} .../>` 형태로 그대로 넘겨서 쓰는 콜백 ref. 일반 `RefObject`가 아니다 (아래 "왜 콜백 ref인가" 참고). |
| `isCameraOn` | `boolean` | `getUserMedia`가 성공해서 스트림을 받고 `<video>`에 연결까지 끝났으면 `true`. |
| `error` | `string \| null` | 카메라 접근이 실패했을 때(권한 거부, 장치 없음 등) `'카메라에 접근할 수 없습니다.'`가 들어온다. 성공하면 `null`. |

---

## 내부 동작 흐름

1. `enabled`가 `true`가 되는 순간(마운트 시 기본값이 `true`거나, 이후 `false → true`로 바뀔 때) `useEffect`가 실행되어
   `navigator.mediaDevices.getUserMedia({ video: true, audio: false })`를 호출한다. 오디오는 요청하지 않는다.
2. 스트림을 받으면:
   - `streamRef.current`에 스트림을 저장해두고 (나중에 `<video>`가 바뀌어도 다시 붙일 수 있도록)
   - 그 순간 이미 마운트돼 있는 `<video>` 엘리먼트(`videoElRef.current`)가 있으면 바로 `srcObject`에 연결
   - `isCameraOn`을 `true`로 바꿈
3. 실패하면(사용자가 권한을 거부했거나 카메라가 없는 경우 등) `error` 메시지를 채운다.
4. `enabled`가 `false`로 바뀌거나 컴포넌트가 언마운트되면 클린업 함수가 실행되어:
   - 진행 중이던 `getUserMedia` 요청이 뒤늦게 성공하더라도 무시하도록 `isCancelled` 플래그를 세우고
   - 이미 받은 스트림이 있으면 `track.stop()`으로 카메라를 꺼서 브라우저의 "카메라 사용 중" 표시가 계속 남지 않게 한다

## 왜 `RefObject` 대신 콜백 ref(`VideoRefCallback`)를 쓰는가

과거엔 평범한 `useRef<HTMLVideoElement>(null)`을 썼는데, 다음과 같은 버그가 있었다:

- 세션 준비 화면(`SessionPrepare`)의 `<video>` → 실제 세션 화면(`CameraMonitor`)의 `<video>`처럼,
  화면이 전환되면서 `<video>` 엘리먼트 자체가 통째로 언마운트되고 새로 마운트되는 경우가 있다.
- `getUserMedia` 이펙트는 `enabled`가 바뀔 때만 다시 실행되는데, 화면 전환은 `enabled`를 바꾸지 않으므로
  이펙트가 다시 안 돈다. 그러면 새로 마운트된 `<video>`에는 `srcObject`가 다시 연결되지 않아서, 실제로는
  카메라가 켜져 있는데도(`isCameraOn === true`) 화면엔 아무것도 안 나오는 버그가 생겼다.

**해결**: `videoRef`를 콜백 함수로 만들어서, `<video>` 엘리먼트가 몇 번을 새로 마운트되든 그때마다
`videoRef(node)`가 호출되게 했다. 콜백 안에서 이미 저장해둔 `streamRef.current`가 있으면 그 즉시 새
엘리먼트에 다시 연결해준다. 그래서 화면이 어떻게 전환되든 스트림이 끊기지 않는다.

이 타입(`VideoRefCallback`)은 `videoRef`/`selfVideoRef` prop을 받는 모든 하위 컴포넌트가 `RefObject` 대신
그대로 써야 한다 — `CameraMonitor`, `SessionPrepare`, `ParticipantGrid`, `ParticipantTile` 전부 이 타입을 쓴다.

## `enabled` 플래그를 쓰는 이유 — 커스텀 권한 화면

기본값이 `true`라서 아무것도 안 넘기면 컴포넌트 마운트와 동시에 브라우저 카메라 권한 프롬프트가 바로 뜬다
(`/session` 페이지가 이 방식 — 세션에 들어가자마자 카메라를 요청).

반면 스터디룸(`/study-room/[roomId]`)은 실제 카메라 요청 전에 `CameraPermissionGate`라는 커스텀 안내
화면("카메라 접근을 허용해주세요")을 먼저 보여줘야 한다. 이때 `enabled=false`로 시작해서 `getUserMedia`
호출 자체를 막아두고, 사용자가 "카메라 허용하기"를 누르는 순간 상태를 `granted`로 바꿔서 그제서야
`enabled=true`가 되어 브라우저의 실제 권한 프롬프트가 뜨게 한다.

## 실제 사용처

### 1. 학습 세션 화면 — [`app/session/page.tsx`](../app/session/page.tsx)

```ts
const { videoRef, isCameraOn, error: cameraError } = useCameraDetection();
```

- `enabled`를 안 넘기므로 기본값 `true` — 페이지에 들어가자마자 카메라 요청.
- 준비 화면(`SessionPrepare`)과 실제 세션 화면(`CameraMonitor`) 두 군데에서 같은 `videoRef`를 그대로 씀.

### 2. 스터디룸 — [`app/study-room/[roomId]/room-context.tsx`](../app/study-room/%5BroomId%5D/room-context.tsx)

```ts
const [cameraPermission, setCameraPermission] = useState<'pending' | 'granted' | 'skipped'>('pending');
const { videoRef, isCameraOn } = useCameraDetection(cameraPermission === 'granted');
```

- `cameraPermission`이 `'granted'`가 되기 전까지는 `enabled=false`라서 카메라 요청이 아예 안 나감.
- `CameraPermissionGate`의 "카메라 허용하기" 버튼이 `cameraPermission`을 `'granted'`로 바꿔주는 순간
  이 훅의 이펙트가 돌기 시작한다.
- `videoRef`는 `ParticipantGrid` → `ParticipantTile`로 내려가서 본인 카메라 타일에 연결된다.

## 알려진 한계

- 졸음/딴짓 등 실제 CV 감지는 하지 않는다 (이름과 달리 스트림 연결만 담당).
- 화면 공유나 오디오는 다루지 않는다 (`audio: false` 고정).
- 카메라 장치를 여러 개 선택하는 기능은 없다 — 브라우저 기본 카메라로 고정.
