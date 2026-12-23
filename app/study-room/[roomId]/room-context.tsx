// 룸 세션 상태(웹캠, 소켓, 전체화면 토글)를 한 곳에서 관리
// isFocusMode는 React state가 아니라 URL 쿼리(?focus=1)로 관리함 — layout.tsx가 리마운트되더라도
// (다른 채널로 이동할 때 실제로 그런 일이 있었음) URL만 보고 항상 같은 값을 읽을 수 있어서 더 확실함

'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCameraDetection, VideoRefCallback } from '@/hooks/useCameraDetection';
import { CallDisconnectReason, ScreenShare, useVideoCall } from '@/hooks/useVideoCall';
import { RoomSocketError, useRoomSocket } from '@/hooks/useRoomSocket';
import { useProfileImages } from '@/hooks/useProfileImages';
import { useLocalProfileImage } from '@/hooks/useLocalProfileImage';
import { ChatMessage, Participant } from '@/types/room';
import { getRoomIconOverride } from '@/lib/utils/room-icon';
import { fetchMyProfile, fetchUserProfile } from '@/lib/api/users';
import {
  JoinInfo,
  deleteRoom,
  deleteRoomErrorMessage,
  fetchRoom,
  fetchRoomMessages,
  fetchRooms,
  isRoomGoneError,
  joinRoom,
  sendRoomInvite,
} from '@/lib/api/rooms';
import { ApiError } from '@/types/api';
import { takePendingInvites } from '@/lib/utils/pending-invites';
import { getJoinInfo } from '@/lib/utils/pending-join';

type CameraPermissionState = 'pending' | 'granted' | 'skipped';

interface RoomContextValue {
  roomId: string;
  roomTitle: string;
  roomIcon: string;
  self: Participant;
  participants: Participant[];
  messages: ChatMessage[];
  sendMessage: (message: string) => void;
  socketError: RoomSocketError;
  videoRef: VideoRefCallback;
  remoteStreams: Record<string, MediaStream>;
  screenShares: ScreenShare[];
  isScreenSharing: boolean;
  toggleScreenShare: () => void;
  isMicOn: boolean;
  toggleMic: () => void;
  callDisconnectReason: CallDisconnectReason; // 'duplicate' = 다른 탭에서 같은 방에 들어가 이 탭 연결이 끊김
  isCameraOn: boolean;
  isFocusMode: boolean;
  toggleFocusMode: () => void;
  isOwner: boolean; // 방장이면 "방 삭제" 버튼을 보여줌
  isDeleting: boolean;
  deleteCurrentRoom: () => void;
  cameraPermission: CameraPermissionState;
  allowCamera: () => void;
  skipCamera: () => void;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const { roomId } = useParams<{ roomId: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFocusMode = searchParams.get('focus') === '1';

  // 커스텀 권한 안내 화면에서 "카메라 허용하기"를 눌러야만 실제 getUserMedia를 호출함
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionState>('pending');
  const { videoRef, isCameraOn, stream } = useCameraDetection(cameraPermission === 'granted');

  // ⚠️ 로그인 연동 전까지는 익명 self로 시작 — /users/me 응답이 오면 실제 id/닉네임으로 교체
  const [self, setSelf] = useState<Participant>({ id: 'self', nickname: '', isSelf: true });
  const [roomTitle, setRoomTitle] = useState('스터디룸');
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // icon은 백엔드에 저장되는 필드가 아니라서, 방 생성 시 로컬에 남겨둔 override를 최우선으로 씀
  const [roomIcon, setRoomIcon] = useState(getRoomIconOverride(roomId) ?? '🎙️');
  // 로비에서 받아 둔 입장 토큰이 있으면 그걸로 시작 (비공개 방은 방 화면에서 비밀번호 없이 다시 요청하면 거절됨)
  const [joinInfo, setJoinInfo] = useState<JoinInfo | null>(() => getJoinInfo(roomId));
  const [history, setHistory] = useState<ChatMessage[]>([]);

  useEffect(() => {
    fetchMyProfile()
      .then((profile) => setSelf({ id: profile.id, nickname: profile.name, isSelf: true, profileImageUrl: profile.profileImageUrl }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    // WebSocket 연결 전 입장 토큰 발급 — 로비에서 이미 받았을 수 있지만 URL로 바로 들어온 경우를 위해 한 번 더 요청
    // (비공개 방은 로비에서 비밀번호로 받으므로 여기서의 실패는 무시). 받은 토큰/방 URL로 화상 통화(LiveKit)에 접속함
    // 없는 방·삭제/종료된 방 주소로 들어오면(404 / 입장 시 ROOM_NOT_FOUND) 안내와 함께 목록으로 돌려보냄
    const leaveGoneRoom = (err: unknown) => {
      if (isRoomGoneError(err)) router.replace('/study-room?notice=room-not-found');
    };
    if (!getJoinInfo(roomId)) {
      joinRoom(roomId)
        .then(setJoinInfo)
        .catch(leaveGoneRoom);
    }
    fetchRoom(roomId)
      .then((preview) => {
        setRoomTitle(preview.name);
        setOwnerId(preview.ownerId);
        setRoomIcon(getRoomIconOverride(roomId) ?? preview.icon);
      })
      .catch(leaveGoneRoom);
    fetchRoomMessages(roomId)
      .then(setHistory)
      .catch(() => {});
  }, [roomId, router]);

  // 카메라 허용/건너뛰기를 고른 뒤에 접속 — 그 전에 들어가면 내 영상 없이 입장해버림
  const { remoteStreams, screenShares, isScreenSharing, toggleScreenShare, isMicOn, toggleMic, disconnectReason } = useVideoCall({
    roomUrl: joinInfo?.roomUrl ?? null,
    token: joinInfo?.token ?? null,
    enabled: cameraPermission !== 'pending',
    videoTrack: stream?.getVideoTracks()[0] ?? null,
  });

  const {
    participants: livePeers,
    messages: liveMessages,
    sendMessage,
    error: socketError,
    isConnected,
    mergeParticipants,
  } = useRoomSocket({ roomId, self });

  // 내가 들어오기 전부터 방에 있던 사람 — 방 목록 API의 participants_preview(실시간 접속자, 최대 5명)로 채움
  useEffect(() => {
    if (!isConnected) return;
    fetchRooms()
      .then((rooms) => {
        const current = rooms.find((r) => r.id === roomId);
        mergeParticipants((current?.previewParticipants ?? []).map((p) => ({ ...p, isSelf: false })));
      })
      .catch(() => {});
  }, [isConnected, roomId, mergeParticipants]);

  // 방을 만들 때 고른 친구 초대 — WS 접속이 확인된 뒤에 보내야 백엔드가 받아줌
  useEffect(() => {
    if (!isConnected) return;
    const invitees = takePendingInvites(roomId);
    if (invitees.length === 0) return;
    Promise.allSettled(invitees.map((id) => sendRoomInvite(roomId, id))).then((results) => {
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed > 0) alert(`친구 ${failed}명에게 초대를 보내지 못했습니다`);
    });
  }, [isConnected, roomId]);
  // 참가자 프로필 사진 — 다른 사람은 GET /users/{id}, 나는 브라우저 저장본(업로드 API 없을 때) → 서버 사진 순
  const peerImages = useProfileImages(livePeers.map((p) => p.id));
  const { image: selfLocalImage } = useLocalProfileImage(self.id === 'self' ? '' : self.id);
  const participants = [
    { ...self, profileImageUrl: selfLocalImage ?? self.profileImageUrl ?? null },
    ...livePeers.filter((p) => p.id !== self.id).map((p) => ({ ...p, profileImageUrl: peerImages[p.id] ?? null })),
  ];

  // 채팅 보낸 사람 이름: 채팅 내역·실시간 채팅 모두 백엔드가 user_id만 주므로
  // ① 지금 방에 있는 참가자 → ② 없으면(이미 나간 사람 등) GET /users/{id}로 조회해서 기억
  const [fetchedNicknames, setFetchedNicknames] = useState<Record<string, string>>({});
  const requestedIdsRef = useRef(new Set<string>());
  const nicknameOf = (userId: string) =>
    participants.find((p) => p.id === userId)?.nickname || fetchedNicknames[userId] || '';
  const rawMessages = [...history, ...liveMessages];
  const unknownIds = [...new Set(rawMessages.map((m) => m.userId))].filter((id) => id && !nicknameOf(id));
  const unknownKey = unknownIds.join(',');

  useEffect(() => {
    if (!unknownKey) return;
    for (const id of unknownKey.split(',')) {
      if (requestedIdsRef.current.has(id)) continue;
      requestedIdsRef.current.add(id);
      fetchUserProfile(id)
        .then((user) => setFetchedNicknames((prev) => ({ ...prev, [id]: user.nickname })))
        .catch(() => setFetchedNicknames((prev) => ({ ...prev, [id]: `사용자 ${id}` })));
    }
  }, [unknownKey]);

  const messages = rawMessages.map((m) => ({ ...m, nickname: nicknameOf(m.userId) || m.nickname || '…' }));

  const isOwner = !!ownerId && ownerId === self.id;

  // 방장: 확인 후 삭제 → 백엔드가 방 안의 모두에게 room:deleted를 보내고, 나는 목록으로 이동
  const deleteCurrentRoom = async () => {
    if (!confirm(`"${roomTitle}" 스터디룸을 삭제할까요?\n방 안에 있는 사람들도 모두 나가게 되고, 되돌릴 수 없습니다.`)) return;
    setIsDeleting(true);
    try {
      await deleteRoom(roomId);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      if (code !== 'ROOM_NOT_FOUND') {
        alert(deleteRoomErrorMessage(code));
        setIsDeleting(false);
        return;
      }
    }
    router.replace('/study-room');
  };

  // 방장이 방을 삭제하면(room:deleted) 다른 참여자는 안내를 잠깐 보여 주고 목록으로 자동 퇴장
  useEffect(() => {
    if (socketError !== 'room_deleted' || isDeleting) return;
    const timer = setTimeout(() => router.replace('/study-room?notice=room-deleted'), 2000);
    return () => clearTimeout(timer);
  }, [socketError, isDeleting, router]);

  const toggleFocusMode = () => {
    router.push(isFocusMode ? pathname : `${pathname}?focus=1`);
  };

  const value: RoomContextValue = {
    roomId,
    roomTitle,
    roomIcon,
    self,
    participants,
    messages,
    sendMessage,
    socketError,
    videoRef,
    remoteStreams,
    screenShares,
    isScreenSharing,
    toggleScreenShare,
    isMicOn,
    toggleMic: () => void toggleMic(),
    callDisconnectReason: disconnectReason,
    isCameraOn,
    isFocusMode,
    toggleFocusMode,
    isOwner,
    isDeleting,
    deleteCurrentRoom: () => void deleteCurrentRoom(),
    cameraPermission,
    allowCamera: () => setCameraPermission('granted'),
    skipCamera: () => setCameraPermission('skipped'),
  };

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoom() {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error('useRoom은 RoomProvider 안에서만 쓸 수 있음');
  return ctx;
}
