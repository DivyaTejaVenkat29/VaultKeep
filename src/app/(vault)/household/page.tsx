import { settingsData } from "@/lib/settings-data";
import { SettingsPanel } from "@/components/settings";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  return (
    <SettingsPanel
      {...await settingsData()}
      householdPage
      initialInvite={(await searchParams).invite}
    />
  );
}
