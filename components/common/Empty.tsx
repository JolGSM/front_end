// 데이터가 없을 때(에러 포함) 공통으로 쓰는 컴포넌트

interface Props {
  message: string;
}

export function Empty({ message }: Props) {
  return (
    <div className="flex items-center justify-center h-full p-6 text-gray-400 text-sm">
      {message}
    </div>
  );
}