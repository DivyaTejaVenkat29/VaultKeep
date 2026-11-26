import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { context } from "@/lib/auth";
import { HttpError } from "@/lib/security";
import { db } from "@/db";
import { appliances, notifications } from "@/db/schema";
import { Shell } from "@/components/shell";
export const dynamic = "force-dynamic";
export default async function VaultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let ctx;
  try {
    ctx = await context();
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) redirect("/login");
    throw e;
  }
  const count = db
    .select()
    .from(appliances)
    .where(eq(appliances.householdId, ctx.household.id))
    .all().length;
  const unread = db
    .select()
    .from(notifications)
    .where(
      and(eq(notifications.userId, ctx.user.id), eq(notifications.read, false)),
    )
    .all().length;
  return (
    <Shell
      name={ctx.user.name}
      household={ctx.household.name}
      plan={ctx.plan}
      unread={unread}
      count={count}
      memberships={ctx.memberships.map((m) => ({
        id: m.household.id,
        name: m.household.name,
      }))}
    >
      {children}
    </Shell>
  );
}
