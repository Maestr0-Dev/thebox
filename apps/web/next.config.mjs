/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true, typescript: { ignoreBuildErrors: true }, eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
    ],
  },
  transpilePackages: ['thebox-core', 'thebox-types', 'thebox-validation'],
};

export default nextConfig;

