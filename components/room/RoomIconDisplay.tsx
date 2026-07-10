// 룸 아이콘 표시 — 이미지를 업로드했으면(data URL) 이미지로, 아니면 기본 이모지로 보여줌
// 부모가 크기(h-*, w-*)와 rounded/overflow-hidden을 잡아주고, 여긴 내용물만 채움

interface Props {
  icon: string;
}

export function RoomIconDisplay({ icon }: Props) {
  if (icon.startsWith('data:image')) {
    // eslint-disable-next-line @next/next/no-img-element -- 사용자가 업로드한 임의 이미지라 next/image 최적화 대상이 아님
    return <img src={icon} alt="" className="h-full w-full object-cover" />;
  }

  return <>{icon}</>;
}
