import { apiError, requireSecret } from "@/lib/security";
import { collectReminders, dispatchReminders } from "@/lib/reminders";
export async function POST(request: Request) {
  try {
    requireSecret(request, "CRON_SECRET");
    const created = collectReminders();
    return Response.json({ created, ...(await dispatchReminders()) });
  } catch (e) {
    return apiError(e);
  }
}
export const GET = POST;
