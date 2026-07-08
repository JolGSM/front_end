/*공부 중 화면 (캠 on, 정지/종료 버튼)*/
// 세션 목록조회/시작/정지/재개/종료/상세조회는 session-service의 몫이지만,
// 이 화면은 백엔드 조회 없이 타이머 + 카메라 미리보기만 로컬로 그려줌

'use client';
import { useRouter } from 'next/navigation';
import { SessionControls } from '@/components/session/SessionControls';
import { ActivityTimer } from '@/components/session/ActivityTimer';
import { CameraMonitor } from '@/components/session/CameraMonitor';
import { useSessionTimer } from '@/hooks/useSessionTimer';
import { useCameraDetection } from '@/hooks/useCameraDetection';

const SESSION_TITLE = '수학 미적분';

export default function SessionPage() {
  const router = useRouter();
  const { formattedTime, totalSeconds, isPaused, togglePause } = useSessionTimer();
  const { videoRef, isCameraOn, error: cameraError } = useCameraDetection();

  const handleEndSession = () => {
    // ⚠️ session-service 종료 API 연동 전 — 총 세션 시간만 실제 값으로 넘기고 나머지 통계/AI 피드백은
    // 백엔드(session-service 상세조회, AI-LLM 세션 피드백) 완성되면 요약 화면에서 실제 데이터로 교체 예정
    const params = new URLSearchParams({ total: String(totalSeconds), title: SESSION_TITLE });
    router.push(`/session/summary?${params.toString()}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-gray-950">
      <SessionControls
        title={SESSION_TITLE}
        targetDuration="1시간 30분"
        isCameraOn={isCameraOn}
        onEndSession={handleEndSession}
      />

      <ActivityTimer
        formattedTime={formattedTime}
        isPaused={isPaused}
        onTogglePause={togglePause}
        stats={{ drowsyCount: 0, distractedCount: 0, awayCount: 0 }}
      />

      <CameraMonitor videoRef={videoRef} isCameraOn={isCameraOn} error={cameraError} />
    </div>
  );
}
