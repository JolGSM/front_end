/*설정: 프로필/CV 감지/알림/다크모드*/
// 프로필(이름/이메일)은 /users/me로 실제 연동됨. 프로필 사진은 서버에 업로드(업로드 API가 없으면 이 브라우저에만 저장). CV 감지 on/off는 저장 API가 없어 이 브라우저(localStorage)에 저장
// 알림은 이 브라우저에 저장되고 실제로 동작함 (components/settings/AlarmSection.tsx)
// 다크 모드만 예외로 실제로 동작함 (app/theme-provider.tsx)

'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/common/Header';
import { AlarmSection } from '@/components/settings/AlarmSection';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { SettingToggleRow } from '@/components/settings/SettingToggleRow';
import { ThemeSection } from '@/components/settings/ThemeSection';
import { WebBlockSection } from '@/components/settings/WebBlockSection';
import { logout } from '@/lib/api/auth';
import { fetchMyProfile } from '@/lib/api/users';
import {
  CvSettingId,
  getCvSettingsServerSnapshot,
  getCvSettingsSnapshot,
  parseCvSettings,
  setCvSetting,
  subscribeCvSettings,
} from '@/lib/utils/cv-settings';

interface ToggleItem {
  id: CvSettingId;
  label: string;
  description: string;
  enabled: boolean;
}

const INITIAL_CV_SETTINGS: ToggleItem[] = [
  { id: 'drowsy', label: '졸음 감지', description: 'EAR 임계값 이하 시 경고', enabled: true },
  { id: 'face-away', label: '얼굴 이탈 감지', description: '카메라 프레임에서 얼굴 사라짐 감지', enabled: true },
  { id: 'head-pose', label: '머리 방향 감지', description: '정면 기준 각도 벗어남 감지', enabled: true }
];

export default function SettingsPage() {
  const router = useRouter();
  // CV 감지 토글은 이 브라우저에 저장 — 새로고침해도 유지
  const cvSaved = parseCvSettings(
    useSyncExternalStore(subscribeCvSettings, getCvSettingsSnapshot, getCvSettingsServerSnapshot)
  );
  const cvSettings = INITIAL_CV_SETTINGS.map((item) => ({ ...item, enabled: cvSaved[item.id] ?? item.enabled }));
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

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">설정</h2>

          <div className="flex flex-col gap-6">
            <ProfileSection
              userId={user.id}
              name={user.name}
              email={user.email}
              serverImageUrl={user.profileImageUrl}
              onServerImageChange={(url) => setUser((prev) => ({ ...prev, profileImageUrl: url }))}
            />

            <WebBlockSection />

            <SettingsSection title="CV 감지 설정">
              <div className="flex flex-col divide-y divide-gray-100 dark:divide-gray-700">
                {cvSettings.map((item) => (
                  <SettingToggleRow
                    key={item.id}
                    label={item.label}
                    description={item.description}
                    checked={item.enabled}
                    onChange={(enabled) => setCvSetting(item.id, enabled)}
                  />
                ))}
              </div>
            </SettingsSection>

            <AlarmSection />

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
