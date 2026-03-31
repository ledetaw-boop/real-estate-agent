/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow larger response bodies for streaming
  experimental: {
    serverComponentsExternalPackages: ['@anthropic-ai/sdk'],
  },
};

export default nextConfig;
