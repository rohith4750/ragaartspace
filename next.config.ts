import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Lets the photo of a product fly from the shop to its own page.
    viewTransition: true,
  },
  images: {
    // The covers of our YouTube videos, and the photos uploaded in the control room.
    remotePatterns: [new URL("https://i.ytimg.com/vi/**"), new URL("https://res.cloudinary.com/**")],
  },
};

export default nextConfig;
