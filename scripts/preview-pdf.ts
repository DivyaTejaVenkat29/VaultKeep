import { writeFileSync, mkdirSync } from "node:fs";
import { db, sqlite } from "../src/db";
import { households } from "../src/db/schema";
import { listAppliances } from "../src/lib/vault";
import { claimPacket } from "../src/lib/pdf";
async function main() {
  const household = db.select().from(households).get();
  if (!household) throw new Error("Run npm run db:setup first.");
  mkdirSync("data/qa", { recursive: true });
  const item = listAppliances(household.id).find((a) => a.brand === "Kent")!;
  writeFileSync("data/qa/claim-packet.pdf", await claimPacket(item));
  sqlite.close();
  console.log("Created data/qa/claim-packet.pdf");
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
