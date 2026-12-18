import { redirect } from "next/navigation";
import { getOpportunities, toPublicUser } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { getCurrentUser } from "@/lib/session";
import { logout } from "../actions";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = todayISO();
  const opportunities = getOpportunities();
  const pub = toPublicUser(user);

  return <Dashboard user={pub} opportunities={opportunities} today={today} onLogout={logout} />;
}
