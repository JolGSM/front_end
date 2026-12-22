// 알람 담당 — 로그인한 모든 화면에서 동작 (app/layout.tsx)
// - 일정: 시작 10분 전과 시작할 때 / 하루 종합 피드백: 밤 9시 이후 하루 한 번
// - 친구 요청·스터디룸 초대: 1분마다 확인
// 오른쪽 위 배너는 자리를 비운 사이에 온 것도 볼 수 있게 직접 닫을 때까지 남음

'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAlarmSetting } from '@/hooks/useAlarmSetting';
import { useNow } from '@/hooks/useNow';
import { usePlansByDate } from '@/hooks/usePlans';
import { fetchReceivedFriendRequests } from '@/lib/api/friends';
import { fetchRoomInvites } from '@/lib/api/rooms';
import { Alarm, ALARM_EVENT, fireAlarm, unlockSound } from '@/lib/utils/alarm';
import { toLocalDateString } from '@/lib/utils/date';
import { getPlanAlarm, PLAN_ALARM_LEAD_MS } from '@/lib/utils/plan-status';

const PUBLIC_PREFIXES = ['/login', '/signup', '/callback', '/auth'];
const CHECK_MS = 15_000;
const PLAN_REFRESH_MS = 5 * 60_000; // 다른 기기에서 바꾼 일정 반영 (이 브라우저에서 바꾼 건 바로 반영됨)
const SOCIAL_REFRESH_MS = 60_000;
const DAILY_HOUR = 21;
const MAX_BANNERS = 4;

const polling = (interval: number) => ({ refetchInterval: interval, refetchIntervalInBackground: true });

export function AlarmCenter() {
  const pathname = usePathname();
  const isPublic = pathname === '/' || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return isPublic ? null : <AlarmRunner pathname={pathname} />;
}

function AlarmRunner({ pathname }: { pathname: string }) {
  const now = useNow(CHECK_MS);
  const planOn = useAlarmSetting('plan');
  const dailyOn = useAlarmSetting('daily');
  const socialOn = useAlarmSetting('social');
  const [banners, setBanners] = useState<Alarm[]>([]);

  const today = toLocalDateString(now);
  // 자정 직후 일정의 "10분 전"은 전날이라, 10분 뒤의 날짜도 함께 봄 (평소엔 오늘과 같아 요청이 늘지 않음)
  const upcomingDate = toLocalDateString(new Date(now.getTime() + PLAN_ALARM_LEAD_MS));
  const planOptions = { enabled: planOn, ...polling(PLAN_REFRESH_MS) };
  const { data: todayPlans } = usePlansByDate(today, planOptions);
  const { data: upcomingPlans } = usePlansByDate(upcomingDate, planOptions);
  const socialOptions = { enabled: socialOn, ...polling(SOCIAL_REFRESH_MS) };
  const { data: requests } = useQuery({ queryKey: ['alarm-friend-requests'], queryFn: fetchReceivedFriendRequests, ...socialOptions });
  const { data: invites } = useQuery({ queryKey: ['alarm-room-invites'], queryFn: fetchRoomInvites, ...socialOptions });

  useEffect(() => {
    const onAlarm = (e: Event) => setBanners((prev) => [...prev, (e as CustomEvent<Alarm>).detail].slice(-MAX_BANNERS));
    window.addEventListener(ALARM_EVENT, onAlarm);
    window.addEventListener('pointerdown', unlockSound);
    window.addEventListener('keydown', unlockSound);
    return () => {
      window.removeEventListener(ALARM_EVENT, onAlarm);
      window.removeEventListener('pointerdown', unlockSound);
      window.removeEventListener('keydown', unlockSound);
    };
  }, []);

  useEffect(() => {
    if (!planOn) return;
    for (const plan of [...(todayPlans ?? []), ...(upcomingPlans ?? [])]) {
      const alarm = getPlanAlarm(plan, now);
      if (alarm) fireAlarm({ ...alarm, href: '/calendar' });
    }
  }, [planOn, todayPlans, upcomingPlans, now]);

  useEffect(() => {
    if (!dailyOn || now.getHours() < DAILY_HOUR) return;
    fireAlarm({
      key: `daily:${today}`,
      title: '오늘 하루를 정리할 시간이에요',
      body: '대시보드에서 하루 종합 피드백을 받아보세요.',
      href: '/dashboard',
    });
  }, [dailyOn, now, today]);

  useEffect(() => {
    if (!socialOn) return;
    for (const r of requests ?? []) {
      fireAlarm({ key: `friend:${r.id}`, title: '새 친구 요청', body: `${r.nickname}님이 친구 요청을 보냈어요.`, href: '/friends' });
    }
    for (const i of invites ?? []) {
      fireAlarm({ key: `invite:${i.id}`, title: '스터디룸 초대', body: `${i.inviterNickname}님이 ${i.roomName}에 초대했어요.`, href: '/study-room' });
    }
  }, [socialOn, requests, invites]);

  const close = (key: string) => setBanners((prev) => prev.filter((b) => b.key !== key));
  // 학습 세션·스터디룸 방 안에서는 화면을 옮기면 진행이 끊기므로 이동 링크를 빼고 내용만 보여줌
  const canLeave = !pathname.startsWith('/session') && !pathname.startsWith('/study-room/');

  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col gap-2 sm:left-auto sm:w-80">
      {banners.map((b) => (
        <div
          key={b.key}
          className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl dark:border-emerald-900 dark:bg-gray-900"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{b.title}</p>
            <p className="break-words text-sm text-gray-500 dark:text-gray-400">{b.body}</p>
            {canLeave && (
              <Link href={b.href} prefetch={false} onClick={() => close(b.key)} className="mt-1 inline-block py-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                확인하기
              </Link>
            )}
          </div>
          <button
            onClick={() => close(b.key)}
            aria-label={`${b.title} 알림 닫기`}
            className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
