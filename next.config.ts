import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Production uses `next build --webpack` (see package.json). Turbopack
  // panics on Render while compiling app/globals.css (PostCSS worker exits).
  turbopack: {},
  serverExternalPackages: ["@prisma/client", "prisma", "bcryptjs"],
  webpack: (config, { webpack }) => {
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(/^node:/, (resource: { request: string }) => {
        resource.request = resource.request.replace(/^node:/, "");
      })
    );
    return config;
  },
  // Allow LAN IPs to access Next.js dev resources (needed for app checkout on phone)
  allowedDevOrigins: [
    "localhost:8081",
    "127.0.0.1:8081",
    "192.168.1.18",
    "192.168.1.18:8081",
    "192.168.1.80",
    "192.168.1.150",
    "192.168.1.148",
    "192.168.1.146",
    "192.168.1.*",
  ],
  // Expo web (browser) calls /api from another origin — needs CORS
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization, X-Requested-With",
          },
          { key: "Access-Control-Max-Age", value: "86400" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.worthkart.in",
          },
        ],
        destination: "https://worthkart.in/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.worthkart.com",
          },
        ],
        destination: "https://worthkart.in/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "worthkart.com",
          },
        ],
        destination: "https://worthkart.in/:path*",
        permanent: true,
      },
      { source: "/pages/contact-us", destination: "/contact-us", permanent: true },
      { source: "/pages/returns", destination: "/refunds-cancellations", permanent: true },
      { source: "/pages/terms-of-use", destination: "/terms-and-conditions", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "**" },
    ],
    unoptimized: true,
  },
};

export default nextConfig;
