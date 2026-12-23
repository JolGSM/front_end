/*공부 중 화면 (캠 on, 정지/종료 버튼)*/
// 세션 시작/일시정지/재개/종료는 session-service(/sessions)에 연동됨 — 모두 Request Body 없음
// 졸음/딴짓 감지: 로컬 감지 헬퍼(detector-helper, ai_dp develop-2 모델)가 켜져 있으면 웹캠 프레임을 보내 실시간 감지,
// 이벤트는 헬퍼가 백엔드(/ai/cv/sessions/{id}/events)에 저장. 헬퍼가 꺼져 있으면 감지 없이 진행
// 카메라로 넘어가기 전에 활동 선택 + 기기 상태 확인 화면(SessionPrepare)을 먼저 보여줌

'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SessionControls } from '@/components/session/SessionControls';
import { ActivityTimer } from '@/components/session/ActivityTimer';
import { CameraMonitor } from '@/components/session/CameraMonitor';
import { ActivityOption, SessionPrepare } from '@/components/session/SessionPrepare';
import { useSessionTimer } from '@/hooks/useSessionTimer';
import { useCameraDetection } from '@/hooks/useCameraDetection';
import { useDetector } from '@/hooks/useDetector';
import { useAlarmSetting } from '@/hooks/useAlarmSetting';
import { useBlockAgent } from '@/hooks/useBlockAgent';
import { cvStatusLabel, useCvStream } from '@/hooks/useCvStream';
import { useFocusTimeline } from '@/hooks/useFocusTimeline';
import { saveFocusTimeline } from '@/lib/utils/focus-timeline';
import { endSession, fetchSessions, pauseSession, resumeSession, startSession } from '@/lib/api/sessions';
import { ApiError } from '@/types/api';
import { parseServerTime } from '@/lib/utils/date';
import { fetchPlansByDate } from '@/lib/api/plans';
import { playAlarmSound } from '@/lib/utils/alarm';
import { getTodayDateString } from '@/lib/utils/date';

// 오늘 일정이 없을 때 쓰는 기본 활동
const FREE_STUDY: ActivityOption = { id: 'free', title: '자유 학습', timeRangeLabel: '', targetDurationLabel: '' };

export default function SessionPage() {
  const router = useRouter();
  const [isPrepared, setIsPrepared] = useState(false);
  const { formattedTime, totalSeconds, isPaused, togglePause, startFrom } = useSessionTimer(isPrepared);
  const { videoRef, videoElementRef, isCameraOn, error: cameraError } = useCameraDetection();
  const sessionIdRef = useRef<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isEnding, setIsEnding] = useState(false);
  const [pauseCount, setPauseCount] = useState(0);
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);
  const [activities, setActivities] = useState<ActivityOption[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');

  useEffect(() => {
    fetchPlansByDate(getTodayDateString())
      .then((plans) => {
        const options = plans.map((p) => ({
          id: p.id,
          title: p.title,
          timeRangeLabel: `${p.startTime} - ${p.endTime}`,
          targetDurationLabel: `목표 ${p.targetDuration}`,
        }));
        setActivities(options);
        if (options.length > 0) setSelectedActivityId(options[0].id);
      })
      .catch(() => {});
  }, []);

  const selectedActivity = activities.find((a) => a.id === selectedActivityId) ?? activities[0] ?? FREE_STUDY;
  const sessionTitle = selectedActivity.title;
  const sessionTargetDuration = selectedActivity.targetDurationLabel.replace(/^목표 /, '');

  const handleStart = () => {
    setIsPrepared(true);
    // 세션 시작 API가 실패해도(백엔드 미연결 등) 로컬 타이머는 계속 동작 — sessionId만 없는 채로 진행
    startSession()
      .then((session) => {
        sessionIdRef.current = session.id;
        setSessionId(session.id);
      })
      .catch(async (err) => {
        // 409 SESSION_ALREADY_IN_PROGRESS: 끝나지 않은 기존 세션을 이어서 씀 (일시정지 상태면 재개)
        if (!(err instanceof ApiError) || err.code !== 'SESSION_ALREADY_IN_PROGRESS') return;
        const sessions = await fetchSessions().catch(() => []);
        const unfinished = sessions.find((s) => s.status !== '종료');
        if (!unfinished) return;
        sessionIdRef.current = unfinished.id;
        setSessionId(unfinished.id);
        if (unfinished.status === '일시정지') await resumeSession(unfinished.id).catch(() => {});
        // 타이머를 기존 세션의 공부 시간에 맞추고, 이어서 진행한다는 걸 알려 줌
        // (한 번도 정지하지 않은 진행 중 세션은 total_study_seconds가 0이라 시작 시각부터 계산)
        const startedAt = parseServerTime(unfinished.startedAt);
        const sinceStart = Math.floor((Date.now() - startedAt.getTime()) / 1000);
        startFrom(unfinished.totalStudySeconds > 0 ? unfinished.totalStudySeconds : sinceStart);
        const startedLabel = startedAt.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        setResumeNotice(`끝나지 않은 세션(${startedLabel} 시작)을 이어서 진행합니다. 새로 시작하려면 이 세션을 종료한 뒤 다시 시작하세요.`);
      });
  };

  const detection = useDetector({
    videoElementRef,
    sessionId,
    enabled: isPrepared && !isPaused && !isEnding && isCameraOn,
  });

  // 졸음은 깰 때까지 3초마다, 딴짓은 시작될 때 한 번 경고음
  const focusAlarmOn = useAlarmSetting('focus');
  const isWatching = focusAlarmOn && isPrepared && !isPaused && !isEnding && isCameraOn;
  const isDrowsy = isWatching && !!detection.status?.active.includes('drowsy');
  const isDistracted = isWatching && !!detection.status?.active.includes('distraction');
  useEffect(() => {
    if (!isDrowsy) return;
    playAlarmSound();
    const timer = setInterval(playAlarmSound, 3000);
    return () => clearInterval(timer);
  }, [isDrowsy]);
  useEffect(() => {
    if (isDistracted) playAlarmSound();
  }, [isDistracted]);

  // 요약 화면 "집중 타임라인"용 기록 — 경고음 설정과 상관없이 실제 감지 상태 기준
  const timeline = useFocusTimeline({
    running: isPrepared && !isEnding,
    isPaused,
    isDrowsy: !!detection.status?.active.includes('drowsy'),
    isDistracted: !!detection.status?.active.includes('distraction'),
  });

  // ai-service CV 스트림 구독(서버 → 브라우저): 분석된 프레임·상태·PERCLOS. 연결 안 되면 기존 감지 헬퍼 표시만 씀
  const cvStream = useCvStream({ sessionId, enabled: isPrepared && !isPaused && !isEnding });
  const cvStatusText = cvStatusLabel(cvStream.status);

  // 웹 차단 에이전트: 세션 진행 중(일시정지 아님)에만 차단. 에이전트가 없으면 차단 없이 진행
  const blocker = useBlockAgent({ enabled: isPrepared && !isPaused && !isEnding, sessionId });

  const handleTogglePause = () => {
    const sessionId = sessionIdRef.current;
    if (sessionId) {
      (isPaused ? resumeSession(sessionId) : pauseSession(sessionId)).catch(() => {});
    }
    if (!isPaused) setPauseCount((n) => n + 1);
    togglePause();
  };

  // 세션 진행 중 새로고침·탭 닫기 시 브라우저 이탈 경고 (타이머가 사라지므로)
  useEffect(() => {
    if (!isPrepared || isEnding) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isPrepared, isEnding]);

  // 세션 진행 중 브라우저 뒤로가기: 확인을 받고, 취소하면 그대로 세션 화면에 머묾
  useEffect(() => {
    if (!isPrepared || isEnding) return;
    history.pushState({ jolgsmSession: true }, '');
    const onPop = () => {
      if (confirm('세션이 진행 중입니다. 나가면 타이머가 사라집니다. 정말 나갈까요?\n(기록을 남기려면 "세션 종료"를 눌러 주세요)')) {
        window.removeEventListener('popstate', onPop);
        history.back();
      } else {
        history.pushState({ jolgsmSession: true }, '');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isPrepared, isEnding]);

  const handleEndSession = async () => {
    const sessionId = sessionIdRef.current;
    saveFocusTimeline(sessionId, timeline.finish());
    setIsEnding(true);
    // 감지 헬퍼의 마지막 이벤트까지 백엔드에 저장한 뒤 세션을 끝내야 요약 화면 통계에 들어감
    await detection.finish();
    await blocker.release();
    // 종료 응답의 total_study_seconds = 일시정지를 뺀 실제 공부 시간
    const ended = sessionId ? await endSession(sessionId).catch(() => null) : null;
    const params = new URLSearchParams({ total: String(totalSeconds), title: sessionTitle });
    if (ended) params.set('study', String(ended.totalStudySeconds));
    if (sessionId) params.set('sessionId', sessionId);
    router.push(`/session/summary?${params.toString()}`);
  };

  if (!isPrepared) {
    return (
      <SessionPrepare
        activities={activities}
        selectedActivityId={selectedActivityId}
        onSelectActivity={setSelectedActivityId}
        videoRef={videoRef}
        isCameraOn={isCameraOn}
        cameraError={cameraError}
        detectorAvailable={detection.available}
        blockAgentAvailable={blocker.available}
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

      {/* 왼쪽: 타이머 / 오른쪽: 카메라(크기 조절 가능) — md 미만에서는 카메라 위, 타이머 아래 */}
      {resumeNotice && (
        <div role="status" className="mx-4 mt-3 flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700 sm:mx-6 dark:bg-amber-500/10 dark:text-amber-300">
          <span className="flex-1">{resumeNotice}</span>
          <button type="button" onClick={() => setResumeNotice(null)} aria-label="안내 닫기" className="-m-1 p-1 opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}
      <main className="flex flex-1 flex-col gap-6 px-4 pb-6 sm:px-6 md:flex-row md:items-center md:gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-3 py-6">
          <ActivityTimer
            formattedTime={formattedTime}
            isPaused={isPaused}
            onTogglePause={handleTogglePause}
            stats={{
              drowsyCount: detection.status?.drowsyCount ?? 0,
              distractedCount: (detection.status?.distractionCount ?? 0) + blocker.blockedCount,
              awayCount: pauseCount,
            }}
          />

          {cvStream.connected && cvStatusText ? (
            <p className="text-center text-xs text-gray-400">
              {cvStatusText}
              {cvStream.perclos !== null && ` · 눈 감김 비율 ${Math.round(cvStream.perclos * 100)}%`}
            </p>
          ) : detection.available && detection.status?.running && (
            <p className="text-center text-xs text-gray-400">
              {detection.status.active.includes('drowsy')
                ? '😴 졸음이 감지되고 있어요'
                : detection.status.active.includes('distraction')
                  ? '📱 집중이 흐트러졌어요'
                  : '감지 AI 작동 중'}
            </p>
          )}
          {detection.error && <p className="text-center text-xs text-red-500">{detection.error}</p>}
        </div>

        <CameraMonitor videoRef={videoRef} isCameraOn={isCameraOn} error={cameraError} aiFrame={cvStream.frame} />
      </main>
    </div>
  );
}
