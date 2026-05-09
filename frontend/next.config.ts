import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "m.media-amazon.com",
      },
      {
        protocol: "https",
        hostname: "images-na.ssl-images-amazon.com",
      },
    ],
  },
  // Allow <img> tags to load data: URIs (Gemini base64 images)
  // No special config needed — <img> handles data URIs natively
};

export default nextConfig;
