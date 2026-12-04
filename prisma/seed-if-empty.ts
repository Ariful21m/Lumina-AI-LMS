/**
 * Seeds the demo data only when the database has no users yet.
 * Used by the production build so the first deploy gets demo accounts,
 * while later deploys never wipe real data.
 */
import { PrismaClient } from "@prisma/client";

async function run() {
  const db = new PrismaClient();
  const users = await db.user.count();
  await db.$disconnect();
  if (users > 0) {
    console.log(`seed-if-empty: ${users} users found, skipping seed.`);
    return;
  }
  console.log("seed-if-empty: empty database, seeding demo data…");
  await import("./seed");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
