import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, members } from "@/db/schema";
import { context } from "./auth";
import { demoEnabled } from "./security";
export async function settingsData() {
  const ctx = await context();
  const people = db
    .select({ name: users.name, email: users.email, role: members.role })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(eq(members.householdId, ctx.household.id))
    .all();
  return {
    name: ctx.user.name,
    email: ctx.user.email,
    household: ctx.household.name,
    plan: ctx.plan,
    role: ctx.role,
    invite: ctx.household.inviteCode,
    alias: `vault+${ctx.user.vaultToken}@inbound.vaultkeep.app`,
    demo: demoEnabled() && ctx.user.email === "demo@vaultkeep.local",
    people,
  };
}
