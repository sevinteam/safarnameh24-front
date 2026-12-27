// Importing next config type
import type { NextConfig } from 'next';

// Defining configs of next.js
const nextConfig: NextConfig = {
  output: 'standalone',
  skipTrailingSlashRedirect: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  // غیرفعال کردن پریفچ یا رندر استاتیک اجباری برای جلوگیری از خطای پره‌رندر هنگام قطع بودن اتصال بیلد به بک‌اندهای داینامیک
  experimental: {
    reactDebugChannel: false,
    optimizePackageImports: [
      'iconsax-react',
      'lucide-react',
      'react-icons',
      'framer-motion',
      'motion',
    ],
  },
  allowedDevOrigins: [
    '**.run.app',
    '*.run.app',
    '**.google.com',
    '**.googleusercontent.com',
    '**.corp.google.com',
    '127.0.0.1',
    'localhost',
  ],

  async redirects() {
    return [
      {
        source: '/hotel/versaytehranhotel',
        destination: '/hotel/tehran/versay',
        statusCode: 301,
      },
      {
        source: '/hotel/khanezitehranhotel',
        destination: '/hotel/tehran/zee-house',
        statusCode: 301,
      },
      {
        source: '/khavar',
        destination: '/hotel/mashhad/khavar',
        statusCode: 301,
      },
    ];
  },

  async rewrites() {
    return [];
  },

  async headers() {
    return [
      {
        source: '/admins/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private',
          },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/api/admins/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private',
          },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/seoadmins/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private',
          },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/api/seoadmins/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private',
          },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 80],
    deviceSizes: [384, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 2592000,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
      {
        protocol: 'https',
        hostname: 'cps.zarvantrip.com',
      },
      {
        protocol: 'http',
        hostname: 'cps.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'www.cps.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'zarvantrip.com',
      },
      {
        protocol: 'http',
        hostname: 'zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'www.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'cps.zarvantrip.com',
      },
      {
        protocol: 'http',
        hostname: 'cps.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'www.cps.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'www.zarvantrip.com',
      },
      {
        protocol: 'https',
        hostname: 'trustseal.enamad.ir',
      },
      // پشتیبانی از لود تصاویر در محیط لوکال
      {
        protocol: 'http',
        hostname: '127.0.0.1',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
};

// Exporting the configs
export default nextConfig;
