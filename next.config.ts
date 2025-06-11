// next.config.js

const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // This should be mostly empty unless you have specific needs like redirects
  // or image domains. For now, keep it clean.
  reactStrictMode: true,
};

module.exports = withPWA(nextConfig);