import { context } from "@/lib/auth";
import { listAppliances } from "@/lib/vault";
import { Dashboard } from "@/components/dashboard";
export default async function Page() {
  const ctx = await context();
  return (
    <Dashboard
      items={listAppliances(ctx.household.id)}
      name={ctx.user.name}
      plan={ctx.plan}
      all
    />
  );
}
