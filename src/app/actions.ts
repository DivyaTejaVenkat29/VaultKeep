"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { context } from "@/lib/auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
export async function markAllNotificationsRead() {
  const ctx = await context();
  db.update(notifications)
    .set({ read: true })
    .where(eq(notifications.userId, ctx.user.id))
    .run();
  revalidatePath("/", "layout");
}
