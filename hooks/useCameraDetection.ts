// 웹캠에 연결해서 자기 모습을 미리보기로 보여주는 훅
// ⚠️ 졸음/딴짓 등 실제 감지 로직은 AI-CV 서비스 몫 — 여기서는 카메라 스트림 연결만 담당
// enabled=false인 동안은 getUserMedia를 아예 호출하지 않음 — 스터디룸처럼 커스텀 권한 안내 화면에서
// 사용자가 "허용"을 누른 다음에만 브라우저 권한 프롬프트가 뜨게 하고 싶을 때 씀 (기본값 true는 기존 동작 유지)

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// 일반 RefObject 대신 콜백 ref를 씀 — 세션 준비 화면(SessionPrepare)의 <video>에서
// 실제 세션 화면(CameraMonitor)의 <video>로 화면이 통째로 바뀌면(엘리먼트 자체가 언마운트/새로 마운트)
// getUserMedia 이펙트는 이미 끝나서 다시 안 불려서 새 엘리먼트엔 srcObject가 안 붙는 문제가 있었음.
// 콜백 ref는 새 엘리먼트가 마운트될 때마다 호출되므로, 그때마다 이미 받아온 스트림을 다시 붙여줌
export type VideoRefCallback = (node: HTMLVideoElement | null) => void;

export function useCameraDetection(enabled = true) {
  const streamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null); // 화상 통화(LiveKit)로 같은 카메라 트랙을 넘겨 쓰기 위함
  const [error, setError] = useState<string | null>(null);

  const videoRef = useCallback<VideoRefCallback>((node) => {
    videoElRef.current = node;
    if (node && streamRef.current) {
      node.srcObject = streamRef.current;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let isCancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (isCancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoElRef.current) {
          videoElRef.current.srcObject = stream;
        }
        setStream(stream);
        setIsCameraOn(true);
      } catch {
        if (!isCancelled) setError('카메라에 접근할 수 없습니다.');
      }
    }

    startCamera();

    return () => {
      isCancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStream(null);
    };
  }, [enabled]);

  // videoElementRef: 현재 <video> 엘리먼트 — 감지 훅(useDetector)이 프레임을 캡처할 때 씀
  return { videoRef, videoElementRef: videoElRef, isCameraOn, stream, error };
}
