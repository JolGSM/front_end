/*공부 중 화면 (캠 on, 정지/종료 버튼)*/
// 세션 시작/일시정지/재개/종료는 session-service에 실제로 연동됨 (⚠️ 요청 바디 필드명은 문서에 없어 추정치)
// CV 감지(졸음/딴짓 카운트)는 아직 프론트에 실제 모델이 없어 통계는 계속 로컬 0으로 표시
// 카메라로 넘어가기 전에 활동 선택 + 기기 상태 확인 화면(SessionPrepare)을 먼저 보여줌

'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SessionControls } from '@/components/session/SessionControls';
import { ActivityTimer } from '@/components/session/ActivityTimer';
import { CameraMonitor } from '@/components/session/CameraMonitor';
import { SessionPrepare, MOCK_ACTIVITY_OPTIONS } from '@/components/session/SessionPrepare';
import { useSessionTimer } from '@/hooks/useSessionTimer';
import { useCameraDetection } from '@/hooks/useCameraDetection';
import { endSession, pauseSession, resumeSession, startSession } from '@/lib/api/sessions';

export default function SessionPage() {
  const router = useRouter();
  const { formattedTime, totalSeconds, isPaused, togglePause } = useSessionTimer();
  const { videoRef, isCameraOn, error: cameraError } = useCameraDetection();
  const sessionIdRef = useRef<string | null>(null);
  const [isEnding, setIsEnding] = useState(false);
  const [isPrepared, setIsPrepared] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState(MOCK_ACTIVITY_OPTIONS[0].id);

  const selectedActivity =
    MOCK_ACTIVITY_OPTIONS.find((a) => a.id === selectedActivityId) ?? MOCK_ACTIVITY_OPTIONS[0];
  const sessionTitle = selectedActivity.title;
  const sessionTargetDuration = selectedActivity.targetDurationLabel.replace(/^목표 /, '');

  const handleStart = () => {
    setIsPrepared(true);
    // 세션 시작 API가 실패해도(백엔드 미연결 등) 로컬 타이머는 계속 동작 — sessionId만 없는 채로 진행
    startSession(sessionTitle, sessionTargetDuration)
      .then((session) => {
        sessionIdRef.current = session.id;
      })
      .catch(() => {});
  };

  const handleTogglePause = () => {
    const sessionId = sessionIdRef.current;
    if (sessionId) {
      (isPaused ? resumeSession(sessionId) : pauseSession(sessionId)).catch(() => {});
    }
    togglePause();
  };

  const handleEndSession = async () => {
    setIsEnding(true);
    const sessionId = sessionIdRef.current;
    if (sessionId) {
      await endSession(sessionId).catch(() => {});
    }
    // ⚠️ 상세 통계·AI 피드백은 AI-CV/AI-LLM 응답 스키마가 아직 확정되지 않아 요약 화면에서는 계속 목업
    const params = new URLSearchParams({ total: String(totalSeconds), title: sessionTitle });
    if (sessionId) params.set('sessionId', sessionId);
    router.push(`/session/summary?${params.toString()}`);
  };

  if (!isPrepared) {
    return (
      <SessionPrepare
        activities={MOCK_ACTIVITY_OPTIONS}
        selectedActivityId={selectedActivityId}
        onSelectActivity={setSelectedActivityId}
        videoRef={videoRef}
        isCameraOn={isCameraOn}
        cameraError={cameraError}
        onStart={handleStart}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-gray-950">
      <SessionControls
        title={sessionTitle}
        targetDuration={sessionTargetDuration}
        isCameraOn={isCameraOn}
        onEndSession={handleEndSession}
        isEnding={isEnding}
      />

      <ActivityTimer
        formattedTime={formattedTime}
        isPaused={isPaused}
        onTogglePause={handleTogglePause}
        stats={{ drowsyCount: 0, distractedCount: 0, awayCount: 0 }}
      />

      <CameraMonitor videoRef={videoRef} isCameraOn={isCameraOn} error={cameraError} />
    </div>
  );
}
