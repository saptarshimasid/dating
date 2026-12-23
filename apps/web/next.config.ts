import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@vybeme/config', '@vybeme/types', '@vybeme/validation'],
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
