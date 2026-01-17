import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactCompiler: true,
  serverExternalPackages: ['@mikro-orm/core', '@mikro-orm/sqlite', '@mikro-orm/migrations'],
};

export default nextConfig;
