/*설정: 프로필/CV 감지/알림/다크모드*/
// 프로필(이름/이메일)은 /users/me로 실제 연동됨. 프로필 사진은 이 브라우저에만 저장(업로드 API 없음). CV 감지·알림 on/off는 백엔드에 저장하는 API가 문서에 없어 로컬 상태로만 동작
// 다크 모드만 예외로 실제로 동작함 (app/theme-provider.tsx)

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { SettingToggleRow } from '@/components/settings/SettingToggleRow';
import { ThemeSection } from '@/components/settings/ThemeSection';
import { WebBlockSection } from '@/components/settings/WebBlockSection';
import { logout } from '@/lib/api/auth';
import { fetchMyProfile } from '@/lib/api/users';

interface ToggleItem {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

const INITIAL_CV_SETTINGS: ToggleItem[] = [
  { id: 'drowsy', label: '졸음 감지', description: 'EAR 임계값 이하 시 경고', enabled: true },
  { id: 'face-away', label: '얼굴 이탈 감지', description: '카메라 프레임에서 얼굴 사라짐 감지', enabled: true },
  { id: 'head-pose', label: '머리 방향 감지', description: '정면 기준 각도 벗어남 감지', enabled: true }
];

const INITIAL_NOTIFICATION_SETTINGS: ToggleItem[] = [
  { id: 'plan-reminder', label: '일정 시작 10분 전 알림', description: '', enabled: true },
  { id: 'daily-feedback', label: '일일 종합 피드백 알림', description: '', enabled: true },
];

export default function SettingsPage() {
  const router = useRouter();
  const [cvSettings, setCvSettings] = useState(INITIAL_CV_SETTINGS);
  const [notificationSettings, setNotificationSettings] = useState(INITIAL_NOTIFICATION_SETTINGS);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [user, setUser] = useState({ id: '', name: '', email: '', profileImageUrl: null as string | null });

  useEffect(() => {
    fetchMyProfile()
      .then((profile) =>
        setUser({ id: profile.id, name: profile.name, email: profile.email, profileImageUrl: profile.profileImageUrl })
      )
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      router.replace('/login');
    }
  };

  const toggleItem = (
    setter: React.Dispatch<React.SetStateAction<ToggleItem[]>>,
    id: string,
    enabled: boolean
  ) => {
    setter((prev) => prev.map((item) => (item.id === id ? { ...item, enabled } : item)));
  };

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">설정</h2>

          <div className="flex flex-col gap-6">
            <ProfileSection userId={user.id} name={user.name} email={user.email} serverImageUrl={user.profileImageUrl} />

            <WebBlockSection />

            <SettingsSection title="CV 감지 설정">
              <div className="flex flex-col divide-y divide-gray-100 dark:divide-gray-700">
                {cvSettings.map((item) => (
                  <SettingToggleRow
                    key={item.id}
                    label={item.label}
                    description={item.description}
                    checked={item.enabled}
                    onChange={(enabled) => toggleItem(setCvSettings, item.id, enabled)}
                  />
                ))}
              </div>
            </SettingsSection>

            <SettingsSection title="알림">
              <div className="flex flex-col divide-y divide-gray-100 dark:divide-gray-700">
                {notificationSettings.map((item) => (
                  <SettingToggleRow
                    key={item.id}
                    label={item.label}
                    checked={item.enabled}
                    onChange={(enabled) => toggleItem(setNotificationSettings, item.id, enabled)}
                  />
                ))}
              </div>
            </SettingsSection>

            <ThemeSection />

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="rounded-2xl border border-red-100 bg-red-50 py-3 text-sm font-medium text-red-500 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
            >
              {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
