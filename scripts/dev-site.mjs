// Runs only the shop or only the admin on this computer, the way they run when they are two
// websites: `npm run dev:shop` and `npm run dev:admin`. Both can run at the same time.
import { spawn } from "node:child_process";

const PORTS = { shop: 3000, admin: 3001 };
const site = process.argv[2];
if (!Object.hasOwn(PORTS, site)) {
  console.error("Use: node scripts/dev-site.mjs shop|admin");
  process.exit(1);
}

const address = (name) => `http://localhost:${PORTS[name]}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(PORTS[site])], {
  stdio: "inherit",
  env: {
    ...process.env,
    SITE: site,
    SHOP_URL: address("shop"),
    ADMIN_URL: address("admin"),
    NEXTAUTH_URL: address(site),
    NEXT_DIST_DIR: site === "admin" ? ".next-admin" : ".next",
  },
});
child.on("exit", (code) => process.exit(code ?? 0));
