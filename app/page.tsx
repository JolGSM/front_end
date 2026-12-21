/*루트(/) — proxy.ts가 로그인 여부에 따라 /dashboard 또는 /login으로 먼저 보냄. 여기까지 오면 대시보드로*/
import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/dashboard');
}
