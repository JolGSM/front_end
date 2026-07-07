// 웹캠에 연결해서 자기 모습을 미리보기로 보여주는 훅
// ⚠️ 졸음/딴짓 등 실제 감지 로직은 AI-CV 서비스 몫 — 여기서는 카메라 스트림 연결만 담당

'use client';
import { useEffect, useRef, useState } from 'react';

export function useCameraDetection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let isCancelled = false;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (isCancelled) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsCameraOn(true);
      } catch {
        if (!isCancelled) setError('카메라에 접근할 수 없습니다.');
      }
    }

    startCamera();

    return () => {
      isCancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { videoRef, isCameraOn, error };
}
