import { redirect } from "next/navigation";
import { checkSavedOpportunity, getOpportunities, toPublicUser } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { getCurrentUser } from "@/lib/session";
import { logout } from "../actions";
import Dashboard, { type DashboardItem } from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = todayISO();
  const items: DashboardItem[] = getOpportunities().map((opp) => ({
    meta: { location: opp.location, source: opp.source, summary: opp.summary },
    result: checkSavedOpportunity(opp, user, today),
  }));
  const pub = toPublicUser(user);

  return (
    <div className="min-h-screen">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <p className="text-2xl font-extrabold tracking-tight text-primary">Opzy</p>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink/70 sm:inline">
              Signed in as <strong className="text-ink">{pub.name}</strong>
            </span>
            <form action={logout}>
              <button type="submit" className="rounded-xl border border-black/20 px-3 py-2 text-sm font-semibold hover:bg-black/5">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <Dashboard user={pub} items={items} today={today} />
    </div>
  );
}
