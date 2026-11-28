const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // static site for GitHub Pages
  basePath,
  trailingSlash: false, // /pflanze/<id>.html like the old build.py site
  images: { unoptimized: true },
}
export default nextConfig
