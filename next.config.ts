import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // The native chart's WebSocket and the signed market data bridge reach the market data server (scripts/market-server.mjs)
  // through this website, so no other port is opened. The port is fixed when the site is built.
  async rewrites() {
    return [{ source: "/market/:path(ws|ingest|health)", destination: `http://127.0.0.1:${process.env.ATC_MARKET_PORT || 3020}/:path` }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};
export default config;
