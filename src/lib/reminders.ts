import { randomUUID } from "node:crypto";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import {
  appliances,
  coverages,
  serviceLogs,
  members,
  notifications,
  users,
} from "@/db/schema";
import { coverageStatus, daysRemaining } from "./warranty";
import { sendMail } from "./mail";
export function collectReminders(now = new Date()) {
  let created = 0;
  db.transaction((tx) => {
    const notify = (
      applianceId: string,
      householdId: string,
      key: string,
      title: string,
      body: string,
    ) => {
      for (const member of tx
        .select()
        .from(members)
        .where(eq(members.householdId, householdId))
        .all()) {
        const result = tx
          .insert(notifications)
          .values({
            id: randomUUID(),
            userId: member.userId,
            applianceId,
            title,
            body,
            dedupeKey: `${key}:${member.userId}`,
            createdAt: now.toISOString(),
          })
          .onConflictDoNothing()
          .run();
        created += result.changes;
      }
    };
    for (const row of tx
      .select({ c: coverages, a: appliances })
      .from(coverages)
      .innerJoin(appliances, eq(coverages.applianceId, appliances.id))
      .all()) {
      const status =
        row.c.isEstimate || !row.a.purchaseDateVerified
          ? "UNKNOWN"
          : coverageStatus(row.c.startDate, row.c.endDate, now);
      tx.update(coverages)
        .set({ status })
        .where(eq(coverages.id, row.c.id))
        .run();
      if (status === "EXPIRING_SOON" && row.a.reviewStatus === "VERIFIED") {
        notify(
          row.a.id,
          row.a.householdId,
          `warranty:${row.a.id}:${row.c.componentName}:${row.c.endDate}`,
          `${row.a.name}: warranty ending soon`,
          `${row.c.componentName} expires on ${row.c.endDate}. Check your documents and contact brand support before expiry.`,
        );
        tx.update(coverages)
          .set({ alert30DaySent: true })
          .where(eq(coverages.id, row.c.id))
          .run();
      }
    }
    for (const row of tx
      .select({ s: serviceLogs, a: appliances })
      .from(serviceLogs)
      .innerJoin(appliances, eq(serviceLogs.applianceId, appliances.id))
      .all()) {
      if (
        row.s.nextServiceDate &&
        daysRemaining(row.s.nextServiceDate, now) >= 0 &&
        daysRemaining(row.s.nextServiceDate, now) <= 30
      )
        notify(
          row.a.id,
          row.a.householdId,
          `service:${row.s.id}:${row.s.nextServiceDate}`,
          `${row.a.name}: service due`,
          `Your next service or AMC visit is due on ${row.s.nextServiceDate}.`,
        );
    }
  });
  return created;
}
export async function dispatchReminders() {
  let delivered = 0,
    failed = 0;
  const pending = db
    .select({ n: notifications, u: users })
    .from(notifications)
    .innerJoin(users, eq(notifications.userId, users.id))
    .where(eq(notifications.delivered, false))
    .all()
    .filter(({ n }) => notificationSupported(n, true))
    .slice(0, 100);
  for (const { n, u } of pending) {
    try {
      await sendMail(u.email, n.title, n.body);
      if (process.env.NOTIFICATION_WEBHOOK_URL) {
        const url = new URL(process.env.NOTIFICATION_WEBHOOK_URL);
        if (url.protocol !== "https:")
          throw new Error("Webhook must use HTTPS");
        const result = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": n.id,
          },
          body: JSON.stringify({ id: n.id, title: n.title, body: n.body }),
          signal: AbortSignal.timeout(10000),
        });
        if (!result.ok) throw new Error("Notification webhook failed");
      }
      db.update(notifications)
        .set({ delivered: true })
        .where(
          and(eq(notifications.id, n.id), eq(notifications.delivered, false)),
        )
        .run();
      delivered++;
    } catch (e) {
      console.error("Notification dispatch failed", n.id, e);
      failed++;
    }
  }
  return { delivered, failed };
}

export function notificationSupported(
  n: { dedupeKey: string; applianceId: string | null; userId: string },
  forDelivery = false,
) {
  if (!n.dedupeKey.startsWith("warranty:")) return true;
  if (!n.applianceId) return false;
  const item = db
    .select()
    .from(appliances)
    .where(eq(appliances.id, n.applianceId))
    .get();
  if (!item?.purchaseDateVerified || item.reviewStatus !== "VERIFIED")
    return false;
  return db
    .select()
    .from(coverages)
    .where(eq(coverages.applianceId, n.applianceId))
    .all()
    .some(
      (c) =>
        !c.isEstimate &&
        Boolean(c.endDate) &&
        n.dedupeKey ===
          `warranty:${item.id}:${c.componentName}:${c.endDate}:${n.userId}` &&
        (!forDelivery ||
          coverageStatus(c.startDate, c.endDate) === "EXPIRING_SOON"),
    );
}
