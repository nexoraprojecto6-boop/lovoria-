/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@lovoria/shared', '@lovoria/templates'],
  eslint: { ignoreDuringBuilds: true }, // o lint corre na raiz do monorepo (pnpm lint)
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      ],
    }];
  },
};
export default nextConfig;
