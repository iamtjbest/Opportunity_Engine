import { redirect } from "next/navigation";
import { loadOpportunities, toPublicUser } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { getCurrentUser } from "@/lib/session";
import { logout, refreshOpportunities } from "../actions";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = todayISO();
  const { opportunities, offline, lastCollectedAt } = await loadOpportunities();
  const pub = toPublicUser(user);

  return (
    <Dashboard
      user={pub}
      initialOpportunities={opportunities}
      initialOffline={offline}
      initialLastCollectedAt={lastCollectedAt}
      today={today}
      onLogout={logout}
      onRefresh={refreshOpportunities}
    />
  );
}
