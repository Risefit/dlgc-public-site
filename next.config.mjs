/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  /**
   * Pages that were merged into another. The old addresses still work, so a
   * bookmark or a link from somewhere else lands in the right place. Add to
   * this list whenever a page is merged; never just remove one.
   */
  async redirects() {
    return [
      { source: '/glide-with-us', destination: '/learn-to-glide', permanent: false },
      { source: '/courses', destination: '/learn-to-glide#courses', permanent: false },
    ];
  },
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
