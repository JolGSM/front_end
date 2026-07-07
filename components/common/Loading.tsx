// 로딩 중 공통으로 쓰는 컴포넌트
// 캘린더 말고 다른 페이지(세션, 대시보드)에서도 재사용

interface Props {
  message?: string;
}

export function Loading({ message = '불러오는 중...' }: Props) {
  return (
    <div className="flex items-center justify-center h-full p-6 text-gray-400 text-sm">
      {message}
    </div>
  );
}