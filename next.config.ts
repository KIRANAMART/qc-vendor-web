import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker image (KAN-62): `standalone` copies only the files the server needs into .next/standalone.
  output: 'standalone',
  // Our own CLAUDE.md is the agent guide; don't let Next generate AGENTS.md.
  agentRules: false,
  poweredByHeader: false,
  // forbidden() -> app/forbidden.tsx with status 403 for pages a role can't open (KAN-169).
  experimental: {
    authInterrupts: true,
    // A photo of a product request is up to 10 MB (KAN-377); proxy.ts cuts larger bodies off.
    proxyClientMaxBodySize: '11mb'
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false
  }
};

export default nextConfig;
