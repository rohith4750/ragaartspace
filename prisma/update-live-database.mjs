// Vercel runs this before it builds the site (see vercel.json). It brings the live database up to
// date, so a new version of the shop never goes online with an old database. When it fails, the
// build stops and the version that is online now stays online.
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const TRIES = 3;

// How to see that a database already has a change that Prisma has no record of, for example
// because the database was made with `prisma db push`.
const ALREADY_THERE = [
  ["20261224175410_init", `to_regclass('"Artwork"') IS NOT NULL`],
  ["20261224190000_order_items_payments_returns", `to_regclass('"OrderItem"') IS NOT NULL`],
  ["20261226100000_product_details_and_custom_orders", `to_regclass('"CustomOrder"') IS NOT NULL`],
];

// Neon's "-pooler" address shares its connections, and database changes need one of their own.
function directAddress(address) {
  return address.replace(/-pooler(?=\.[^/]*neon\.tech)/, "");
}

function prisma(url, ...args) {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}

async function changesWithoutRecord(url) {
  const db = new PrismaClient({ datasourceUrl: url });
  try {
    const [{ hasRecords }] = await db.$queryRawUnsafe(
      `SELECT to_regclass('"_prisma_migrations"') IS NOT NULL AS "hasRecords"`,
    );
    const records = hasRecords
      ? await db.$queryRawUnsafe(`SELECT migration_name AS name FROM "_prisma_migrations" WHERE rolled_back_at IS NULL`)
      : [];
    const recorded = new Set(records.map((record) => record.name));

    const missing = [];
    for (const [name, test] of ALREADY_THERE) {
      const [{ there }] = await db.$queryRawUnsafe(`SELECT ${test} AS "there"`);
      if (there && !recorded.has(name)) missing.push(name);
    }
    return missing;
  } finally {
    await db.$disconnect();
  }
}

async function updateDatabase(url) {
  for (const name of await changesWithoutRecord(url)) {
    prisma(url, "migrate", "resolve", "--applied", name);
  }
  prisma(url, "migrate", "deploy");
}

const site = process.env.VERCEL_ENV;
const address = process.env.DATABASE_URL;

if (site === "preview") {
  console.log("This is a test version, so the live database is left alone.");
} else if (site !== "production") {
  console.error("VERCEL_ENV is not set, so it is not clear if this is the live site. Nothing was changed.");
  process.exit(1);
} else if (!address) {
  console.log("This project has no DATABASE_URL, so there is no database to update.");
} else {
  // A sleeping database, or another build that updates it at the same moment, needs a second try.
  for (let attempt = 1; ; attempt++) {
    try {
      await updateDatabase(directAddress(address));
      console.log("The live database is up to date.");
      break;
    } catch (error) {
      console.error(`Try ${attempt} of ${TRIES} failed: ${error.message}`);
      if (attempt === TRIES) {
        console.error("The live database is not up to date, so this version does not go online.");
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}
