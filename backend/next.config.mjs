/** @type {import('next').NextConfig} */
const nextConfig = {
  // gzip would buffer the real-time event stream (/api/events)
  compress: false,
  experimental: { serverComponentsExternalPackages: ['better-sqlite3'] },
}
export default nextConfig
