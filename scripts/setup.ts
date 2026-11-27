import { config } from "dotenv";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
config({ path: ".env.local", quiet: true } as Parameters<typeof config>[0]);
config();
async function main() {
  if (process.argv.includes("--production"))
    Object.assign(process.env, { NODE_ENV: "production" });
  if (!process.env.NEXTAUTH_SECRET) {
    if (process.env.NODE_ENV === "production")
      throw new Error("Set NEXTAUTH_SECRET before production startup.");
    if (!existsSync(".env.local"))
      writeFileSync(
        ".env.local",
        `NEXTAUTH_SECRET=${randomBytes(32).toString("hex")}\nNEXTAUTH_URL=http://localhost:3001\n`,
      );
    config({ path: ".env.local" });
  }
  mkdirSync("data", { recursive: true });
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const { db, sqlite } = await import("../src/db");
  migrate(db, { migrationsFolder: "./drizzle" });
  if (
    process.env.DEMO_MODE === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.DEMO_MODE !== "false")
  ) {
    const { seed } = await import("../src/db/seed");
    await seed();
    const { collectReminders } = await import("../src/lib/reminders");
    collectReminders();
  }
  sqlite.close();
  console.log("VaultKeep database ready.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
