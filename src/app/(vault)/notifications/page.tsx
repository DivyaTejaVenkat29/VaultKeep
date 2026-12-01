import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { context } from "@/lib/auth";
import { notificationSupported } from "@/lib/reminders";
import { NotificationList } from "@/components/notifications";
export default async function Page() {
  const ctx = await context();
  return (
    <NotificationList
      items={db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, ctx.user.id))
        .orderBy(desc(notifications.createdAt))
        .all()
        .map((n) =>
          notificationSupported(n)
            ? n
            : {
                ...n,
                title: "Earlier warranty reminder needs review",
                body: "The purchase date or warranty terms for this reminder are no longer confirmed. Review the appliance before relying on this alert.",
              },
        )}
    />
  );
}
