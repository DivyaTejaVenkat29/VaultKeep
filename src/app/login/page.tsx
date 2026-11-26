import { Login } from "@/components/login";
import { demoEnabled } from "@/lib/security";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return <Login demo={demoEnabled()} token={(await searchParams).token} />;
}
