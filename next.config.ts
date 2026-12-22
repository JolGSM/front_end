import type { NextConfig } from "next";

// 졸음·딴짓 감지 로컬 헬퍼(detector-helper/server.py) — 브라우저는 /detector/* 로 부름
const DETECTOR_URL = (process.env.DETECTOR_URL ?? "http://127.0.0.1:8765").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // 개발 모드의 "N" 배지가 오른쪽 아래 챗봇 버튼을 가리지 않도록 왼쪽 아래로 (배포 빌드엔 배지 없음)
  devIndicators: { position: "bottom-left" },
  async rewrites() {
    return [
      {
        source: "/detector/:path*",
        destination: `${DETECTOR_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
