import { settingsData } from "@/lib/settings-data";
import { SettingsPanel } from "@/components/settings";
export default async function Page() {
  return <SettingsPanel {...await settingsData()} />;
}
