/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';

const nextConfig = {
  // Static export for cPanel shared hosting under /reviews/
  ...(isDev ? {} : { output: 'export' }),
  basePath: '/reviews',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isDev
    ? {
        async rewrites() {
          const apiPort = process.env.LOCAL_API_PORT || '3001';
          return [
            {
              source: '/api/:path*',
              destination: `http://127.0.0.1:${apiPort}/api/:path*`,
              basePath: false,
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
