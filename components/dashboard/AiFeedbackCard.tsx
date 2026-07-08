// AI 일일 인사이트 카드
// ⚠️ message는 아직 AI-LLM 연동 전까지 쓰는 정적 목업 (dashboard/page.tsx 참고)

interface Props {
  message: string;
}

export function AiFeedbackCard({ message }: Props) {
  return (
    <div className="rounded-2xl bg-emerald-50 p-5 dark:bg-emerald-500/10">
      <div className="mb-2 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <h3 className="font-bold text-emerald-700 dark:text-emerald-400">AI 일일 인사이트</h3>
      </div>
      <p className="text-sm text-emerald-800 dark:text-emerald-300">{message}</p>
    </div>
  );
}
