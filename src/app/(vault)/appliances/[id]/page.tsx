import { notFound } from "next/navigation";
import { context } from "@/lib/auth";
import { getAppliance } from "@/lib/vault";
import { HttpError } from "@/lib/security";
import { Detail } from "@/components/detail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await context();
  let item;
  try {
    item = getAppliance((await params).id, ctx.household.id);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
  return <Detail item={item} plan={ctx.plan} />;
}
