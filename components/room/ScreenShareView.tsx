// 화면 공유 보기 — 누군가 화면을 공유 중이면 그리드 위에 크게 보여줌 (여러 명이면 나란히)

'use client';
import { useEffect, useRef } from 'react';
import { Participant } from '@/types/room';
import { ScreenShare } from '@/hooks/useDailyCall';

function ShareTile({ share, name }: { share: ScreenShare; name: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = share.stream;
  }, [share.stream]);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-black">
      {/* 내 화면은 미리보기라 muted (소리 되울림 방지) */}
      <video ref={ref} autoPlay playsInline muted={share.isSelf} className="aspect-video max-h-[60vh] w-full object-contain" />
      <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
        {share.isSelf ? '내 화면 공유 중' : `${name}님의 화면`}
      </span>
    </div>
  );
}

interface Props {
  shares: ScreenShare[];
  participants: Participant[];
}

export function ScreenShareView({ shares, participants }: Props) {
  if (shares.length === 0) return null;
  return (
    <div className={`grid gap-3 px-3 pt-3 sm:gap-4 sm:px-6 sm:pt-6 ${shares.length > 1 ? 'md:grid-cols-2' : ''}`}>
      {shares.map((share) => (
        <ShareTile
          key={share.userId}
          share={share}
          name={participants.find((p) => p.id === share.userId)?.nickname || '참가자'}
        />
      ))}
    </div>
  );
}
