import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['pdf-parse'],
  typescript: {
    // During hackathon development — type errors are caught by IDE
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
