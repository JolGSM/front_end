import type { NextConfig } from "next";

// 백엔드 gateway(JolGSM/back_end의 gateway, 기본 :8000)는 CORS 미들웨어도 OPTIONS 라우트도 없어서
// 브라우저가 다른 출처로 직접 호출하면 preflight에서 막힘 → 같은 출처의 /backend/* 로 받아서 Next 서버가 대신 전달
const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:8000").replace(/\/$/, "");
// 졸음·딴짓 감지 로컬 헬퍼(detector-helper/server.py) — 브라우저는 /detector/* 로 부름
const DETECTOR_URL = (process.env.DETECTOR_URL ?? "http://127.0.0.1:8765").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${BACKEND_URL}/:path*`,
      },
      {
        source: "/detector/:path*",
        destination: `${DETECTOR_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
