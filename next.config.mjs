import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  // Allow explicit local development hostnames, without widening production access.
  allowedDevOrigins: (process.env.PXVIEW_DOCS_DEV_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
};

export default withMDX(config);
