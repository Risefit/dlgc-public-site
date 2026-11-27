/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Photographs still fetched from the club's present website, until
    // scripts/copy-public-files.mjs has copied them in (README).
    remotePatterns: [
      { protocol: 'https', hostname: 'www.glidingclub.org.uk' },
      { protocol: 'https', hostname: 'glidingclub.org.uk' },
    ],
  },
};

export default nextConfig;
