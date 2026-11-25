/** @type {import('next').NextConfig} */
const API = process.env.API_URL || "http://localhost:4000";

const nextConfig = {
  // كل طلبات /api بتتحول لسيرفر Express
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/api/:path*` }];
  },
  // الحد الافتراضي للطلبات اللي بتعدي على الـ proxy هو 10 ميجا؛ بنعليه عشان المرفقات الكبيرة وملفات الاستيراد
  experimental: { proxyClientMaxBodySize: "250mb", proxyTimeout: 600000 },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
