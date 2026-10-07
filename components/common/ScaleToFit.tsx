// 자식 레이아웃을 고정 디자인 너비로 렌더링한 뒤, 창이 그 너비보다 좁아지면
// 통째로 축소(zoom-out)해서 보여주는 래퍼.
// 가로세로 비율이 깨지지 않도록 가로/세로에 같은 배율을 적용한다.
//
// 창이 디자인 너비보다 넓을 때는 아무 것도 건드리지 않고 그대로 렌더링한다 —
// 그래야 calendar/today 패널이 원래처럼 화면 오른쪽 끝까지 꽉 채워지고,
// 오른쪽에 불필요한 흰 여백이 남지 않는다.
//
// minScale 밑으로는 더 줄이지 않고, 대신 가로 스크롤바로 나머지를 보게 한다 —
// 글자/버튼이 너무 작아지는 것보다 스크롤이 생기는 쪽이 낫다는 판단.
//
// transform: scale()은 레이아웃 박스 크기를 바꾸지 않는다(시각적으로만 축소됨).
// 그래서 스케일된 div를 바로 스크롤 컨테이너에 넣으면, 스크롤 가능 영역이
// 축소 전 원래 너비(width)만큼 잡혀서 끝까지 스크롤했을 때 콘텐츠가 끝난
// 뒤의 빈 여백까지 스크롤되는 문제가 생긴다. 그래서 중간에 "실제 화면에 보이는
// 크기(width*scale)"로 딱 맞춘 sizer를 하나 더 두고 overflow:hidden을 걸어,
// 스크롤 가능 영역이 정확히 축소된 콘텐츠 크기만큼만 생기도록 한다.
//
// h-screen(100vh)을 쓰는 자식(사이드바, 오늘의 일정 패널)은 축소된 뒤에도
// "진짜 화면 높이"를 그대로 요구해서, 축소 비율만큼 바닥에 흰 여백이 남는다.
// 그래서 내부 콘텐츠 높이를 "뷰포트 높이 / 배율"로 미리 늘려두고 h-screen 대신
// h-full(부모 기준 100%)을 쓰게 해, 축소 후 실제 렌더 높이가 뷰포트 높이와
// 정확히 같아지도록 한다 — 바닥 흰 여백도 생기지 않는다.

'use client';
import { useEffect, useState } from 'react';

interface ScaleToFitProps {
  width: number; // 디자인 기준 너비(px)
  minScale?: number; // 이 배율 밑으로는 더 줄이지 않고 가로 스크롤을 허용
  children: React.ReactNode;
}

export function ScaleToFit({ width, minScale = 0.75, children }: ScaleToFitProps) {
  const [scale, setScale] = useState(1);
  const [viewportHeight, setViewportHeight] = useState(900);

  useEffect(() => {
    function update() {
      setScale(Math.min(1, Math.max(minScale, window.innerWidth / width)));
      setViewportHeight(window.innerHeight);
    }
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [width, minScale]);

  if (scale >= 1) {
    return <>{children}</>;
  }

  const contentHeight = viewportHeight / scale;

  return (
    <div style={{ height: viewportHeight, overflowX: 'auto', overflowY: 'hidden' }}>
      <div style={{ width: width * scale, height: viewportHeight, overflow: 'hidden' }}>
        <div
          className="[&_aside]:!h-full"
          style={{ width, height: contentHeight, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
