import type { NextConfig } from "next";

// The shop and the admin can be two websites. See "Two websites" in README.md.
const { SITE = "", SHOP_URL = "", ADMIN_URL = "" } = process.env;

if (!["", "shop", "admin"].includes(SITE)) {
  throw new Error(`SITE is "${SITE}", but it has to be "shop", "admin" or empty.`);
}
if (SITE && ![SHOP_URL, ADMIN_URL].every((url) => /^https?:\/\/[^/]+\/?$/.test(url))) {
  throw new Error("With SITE set, SHOP_URL and ADMIN_URL have to be the full addresses of both websites.");
}

const nextConfig: NextConfig = {
  // Lets both websites run at the same time on one computer (see scripts/dev-site.mjs).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  env: { SITE, SHOP_URL },
  experimental: {
    // Lets the photo of a product fly from the shop to its own page.
    viewTransition: true,
  },
  images: {
    // The covers of our YouTube videos, and the photos uploaded in the control room.
    remotePatterns: [new URL("https://i.ytimg.com/vi/**"), new URL("https://res.cloudinary.com/**")],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
