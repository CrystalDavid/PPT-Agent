/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  typescript: { tsconfigPath: 'configs/tsconfig.json' },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:3001/api/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
