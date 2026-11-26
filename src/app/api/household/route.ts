import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, households, members, notifications } from "@/db/schema";
import { context } from "@/lib/auth";
import {
  apiError,
  sameOrigin,
  HttpError,
  demoEnabled,
  rateLimit,
} from "@/lib/security";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ctx = await context();
    const data = z
      .object({
        action: z.enum(["plan", "invite", "join", "switch", "rename", "read"]),
        value: z.string().max(100).optional(),
      })
      .parse(await request.json());
    switch (data.action) {
      case "plan": {
        if (!demoEnabled() || ctx.user.email !== "demo@vaultkeep.local")
          throw new HttpError(
            403,
            "Plan toggling is only available for the demo account.",
          );
        if (ctx.role !== "OWNER")
          throw new HttpError(403, "Only the owner can change the plan.");
        const count = db
          .select()
          .from(members)
          .where(eq(members.householdId, ctx.household.id))
          .all().length;
        if (ctx.user.planTier === "PRO" && count > 1)
          throw new HttpError(
            409,
            "A shared household cannot be downgraded to a single-user plan.",
          );
        db.update(users)
          .set({ planTier: ctx.user.planTier === "PRO" ? "FREE" : "PRO" })
          .where(eq(users.id, ctx.user.id))
          .run();
        break;
      }
      case "invite":
        if (ctx.plan !== "PRO")
          throw new HttpError(402, "Household sharing requires Pro.");
        if (ctx.role !== "OWNER")
          throw new HttpError(403, "Only the owner can rotate invitations.");
        db.update(households)
          .set({ inviteCode: randomUUID() })
          .where(eq(households.id, ctx.household.id))
          .run();
        break;
      case "join": {
        rateLimit(`join:${ctx.user.id}`, 10, 900000);
        const target = db
          .select()
          .from(households)
          .where(eq(households.inviteCode, data.value || ""))
          .get();
        if (!target) throw new HttpError(404, "Invitation not found");
        const owner = db
          .select()
          .from(users)
          .where(eq(users.id, target.ownerId))
          .get();
        if (owner?.planTier !== "PRO")
          throw new HttpError(
            402,
            "The household owner needs Pro for sharing.",
          );
        db.insert(members)
          .values({
            id: randomUUID(),
            householdId: target.id,
            userId: ctx.user.id,
            role: "MEMBER",
            joinedAt: new Date().toISOString(),
          })
          .onConflictDoNothing()
          .run();
        (await cookies()).set("household", target.id, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
        });
        break;
      }
      case "switch":
        if (!ctx.memberships.some((m) => m.household.id === data.value))
          throw new HttpError(403, "Not a household member");
        (await cookies()).set("household", data.value!, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
        });
        break;
      case "rename":
        if (ctx.role !== "OWNER")
          throw new HttpError(403, "Only the owner can rename this household");
        if (!data.value?.trim())
          throw new HttpError(400, "Enter a household name");
        db.update(households)
          .set({ name: data.value.trim() })
          .where(eq(households.id, ctx.household.id))
          .run();
        break;
      case "read":
        db.update(notifications)
          .set({ read: true })
          .where(
            data.value
              ? and(
                  eq(notifications.userId, ctx.user.id),
                  eq(notifications.id, data.value),
                )
              : eq(notifications.userId, ctx.user.id),
          )
          .run();
        break;
    }
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
