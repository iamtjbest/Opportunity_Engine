"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/dates";
import { templateExplanation, templateNextSteps } from "@/lib/explain";
import type { IngestSummary } from "@/lib/ingest";
import type { CheckResult, Opportunity, PublicUser, VerdictStatus } from "@/lib/types";
import { computeStats, evaluate, VERDICT_LABEL } from "@/lib/verdict";
import CheckBox from "@/components/CheckBox";
import MyListTracker from "@/components/MyListTracker";
import ProfilePanel from "@/components/ProfilePanel";
import { VerdictBadge } from "@/components/VerdictBadge";
import { VerdictCard } from "@/components/VerdictCard";
import { useProfile } from "@/components/useProfile";
import { useSavedList } from "@/components/useSavedList";

export type DashboardItem = {
  meta: { location: string; source: string; summary: string };
  result: CheckResult;
};

const ORDER: Record<VerdictStatus, number> = { eligible: 0, missing_info: 1, not_eligible: 2 };
type Filter = "all" | VerdictStatus;
type Tab = "opportunities" | "list" | "profile";

export default function Dashboard({
  user,
  initialOpportunities,
  initialOffline,
  initialLastCollectedAt,
  today,
  onLogout,
  onRefresh,
}: {
  user: PublicUser;
  initialOpportunities: Opportunity[];
  initialOffline: boolean;
  initialLastCollectedAt: string | null;
  today: string;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<{ summary: IngestSummary; opportunities: Opportunity[]; offline: boolean }>;
}) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>(initialOpportunities);
  const [offline, setOffline] = useState<boolean>(initialOffline);
  const [lastCollectedAt, setLastCollectedAt] = useState<string | null>(initialLastCollectedAt);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("opportunities");
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const checkBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/opportunities")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { opportunities?: Opportunity[]; offline?: boolean; lastCollectedAt?: string | null } | null) => {
        if (!active || !data?.opportunities) return;
        setOpportunities(data.opportunities);
        setOffline(!!data.offline);
        setLastCollectedAt(data.lastCollectedAt ?? null);
      })
      .catch(() => {
        if (active) setOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const { profile, isCustomized, save: saveProfile, reset: resetProfile } = useProfile(user);
  const saved = useSavedList(user.id);

  // Recompute all verdicts immediately whenever the active profile changes.
  const items: DashboardItem[] = useMemo(() => {
    return opportunities.map((opp) => {
      const verdict = evaluate(opp.requirements, profile, today);
      return {
        meta: { location: opp.location, source: opp.source, summary: opp.summary },
        result: {
          opportunity: {
            id: opp.id,
            title: opp.title,
            organisation: opp.organisation,
            type: opp.type,
            sourceUrl: opp.sourceUrl,
          },
          requirements: opp.requirements,
          verdict,
          explanation: templateExplanation(verdict, opp.title),
          nextSteps: templateNextSteps(verdict, opp.requirements, opp.title),
          source: "template",
        },
      };
    });
  }, [opportunities, profile, today]);

  const stats = useMemo(() => computeStats(items.map((i) => i.result), today), [items, today]);

  const sorted = useMemo(
    () => [...items].sort((a, b) => ORDER[a.result.verdict.status] - ORDER[b.result.verdict.status]),
    [items],
  );
  const counts = useMemo(() => {
    const c: Record<VerdictStatus, number> = { eligible: 0, not_eligible: 0, missing_info: 0 };
    items.forEach((i) => c[i.result.verdict.status]++);
    return c;
  }, [items]);
  const visible = filter === "all" ? sorted : sorted.filter((i) => i.result.verdict.status === filter);
  const freshById = useMemo(() => new Map(items.map((i) => [i.result.opportunity.id, i.result])), [items]);

  const firstName = (profile.name || profile.id).split(" ")[0];
  const grade = `${profile.cgpa.toFixed(2)}/${profile.cgpaScale.toFixed(1)}`;

  function scrollToCheckBox() {
    if (tab === "profile") setTab("opportunities");
    setTimeout(() => {
      checkBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshNote(null);
    try {
      const res = await onRefresh();
      setOpportunities(res.opportunities);
      setOffline(res.offline);
      setLastCollectedAt(res.summary.lastCollectedAt);
      if (res.summary.error) {
        setRefreshNote(res.summary.error);
      } else if (res.summary.remotiveSkippedCooldown) {
        setRefreshNote("Added 0, skipped 0 (Remotive fetched within the last 6 hours).");
      } else {
        setRefreshNote(`Added ${res.summary.added}, skipped ${res.summary.skipped}.`);
      }
    } catch (err) {
      setRefreshNote(err instanceof Error ? err.message : "Refresh failed.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setTab("opportunities")}
              className="text-2xl font-extrabold tracking-tight text-primary"
            >
              Opzy
            </button>
            <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
              {(
                [
                  ["opportunities", `Opportunities (${items.length})`],
                  ["list", `My list (${saved.items.length})`],
                  ["profile", "Profile"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-current={tab === key ? "page" : undefined}
                  className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
                    tab === key ? "bg-primary/10 text-primary" : "text-ink/70 hover:bg-black/5 hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scrollToCheckBox}
              className="rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Check an opportunity
            </button>
            <form action={onLogout}>
              <button type="submit" className="rounded-xl border border-black/20 px-3 py-2 text-sm font-semibold hover:bg-black/5">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold">Hi {firstName} 👋</h1>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className="text-sm font-semibold text-primary underline"
            >
              Edit profile
            </button>
          </div>
          <p className="mt-1 text-ink/70">Checked against your profile on {formatDate(today)}:</p>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {[
              `${profile.state}, ${profile.country}`,
              profile.educationLevel === "undergraduate" && profile.yearOfStudy
                ? `${profile.yearOfStudy}00L undergraduate`
                : `${profile.educationLevel[0].toUpperCase()}${profile.educationLevel.slice(1)}`,
              profile.fieldOfStudy,
              `CGPA ${grade}${profile.gradeClass ? ` · ${profile.gradeClass}` : ""}`,
            ].map((t) => (
              <li key={t} className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-black/5 pt-4">
            <div className="rounded-xl bg-eligible/10 px-4 py-3">
              <p className="text-2xl font-extrabold text-eligible">{stats.eligible}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Eligible</p>
            </div>
            <div className="rounded-xl bg-missing/10 px-4 py-3">
              <p className="text-2xl font-extrabold text-missing">{stats.missingInfo}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Missing info</p>
            </div>
            <div className="rounded-xl bg-primary/10 px-4 py-3">
              <p className="text-2xl font-extrabold text-primary">{stats.closingSoon}</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Closing in 30d</p>
            </div>
          </div>
        </section>

        {tab === "profile" && (
          <div className="mt-6">
            <ProfilePanel
              profile={profile}
              isCustomized={isCustomized}
              onSave={saveProfile}
              onReset={resetProfile}
            />
          </div>
        )}

        {tab === "opportunities" && (
          <div className="mt-6">
            {offline && (
              <p
                role="status"
                className="mb-4 rounded-xl border border-missing/30 bg-missing/10 px-4 py-2.5 text-sm font-medium text-missing"
              >
                Offline sample data: showing built-in listings because the database is unavailable or not seeded yet.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(["all", "eligible", "missing_info", "not_eligible"] as Filter[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                      filter === f ? "border-ink bg-ink text-white" : "border-black/20 bg-white hover:bg-black/5"
                    }`}
                  >
                    {f === "all" ? `All (${items.length})` : `${VERDICT_LABEL[f]} (${counts[f]})`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="rounded-xl border border-primary px-4 py-1.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-50"
              >
                {refreshing ? "Refreshing…" : "Refresh opportunities"}
              </button>
            </div>
            {(refreshNote || lastCollectedAt) && (
              <p role="status" className="mt-2 text-sm text-ink/70">
                {refreshNote && <span className="font-medium text-ink">{refreshNote} </span>}
                {lastCollectedAt && (
                  <span>
                    Last collected at:{" "}
                    {new Date(lastCollectedAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                )}
              </p>
            )}

            <ul className="mt-4 space-y-4">
              {visible.map(({ meta, result }) => {
                const id = result.opportunity.id;
                const open = openId === id;
                const opp = opportunities.find((o) => o.id === id);
                const isRemotive = opp?.origin === "collected" && opp.source === "Remotive";
                return (
                  <li key={id} className="rounded-2xl border border-black/10 bg-white">
                    <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{result.opportunity.type}</p>
                          {isRemotive ? (
                            <a
                              href="https://remotive.com"
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary underline"
                            >
                              via Remotive
                            </a>
                          ) : (
                            <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium text-ink/60">
                              Sample listing
                            </span>
                          )}
                        </div>
                        <h2 className="mt-0.5 text-lg font-bold leading-snug">{result.opportunity.title}</h2>
                        <p className="text-ink/70">{result.opportunity.organisation}</p>
                        <p className="mt-2 text-ink/80">{meta.summary}</p>
                        <p className="mt-2 text-sm text-ink/60">
                          Deadline: <strong className="text-ink">{formatDate(result.requirements.deadline)}</strong> · {meta.location} · Seen on: {meta.source}
                        </p>
                      </div>
                      <VerdictBadge status={result.verdict.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 border-t border-black/5 px-5 py-3">
                      <button
                        onClick={() => setOpenId(open ? null : id)}
                        aria-expanded={open}
                        className="rounded-xl border border-primary px-4 py-2 font-semibold text-primary hover:bg-primary hover:text-white"
                      >
                        {open ? "Hide verdict" : "See why"}
                      </button>
                      {result.opportunity.sourceUrl && (
                        <a
                          href={result.opportunity.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-black/20 px-4 py-2 text-sm font-semibold text-ink hover:bg-black/5"
                        >
                          View and apply
                        </a>
                      )}
                      {saved.isSaved(id) ? (
                        <span className="text-sm font-semibold text-primary">✓ In my list</span>
                      ) : (
                        <button onClick={() => saved.add(result)} className="text-sm font-semibold text-ink/70 underline hover:text-ink">
                          Add to my list
                        </button>
                      )}
                    </div>
                    {open && (
                      <div className="border-t border-black/5 bg-bg p-3 sm:p-4">
                        <VerdictCard result={result} saved={saved.isSaved(id)} onSave={() => saved.add(result)} onRemove={() => saved.remove(id)} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {tab === "list" && (
          <div className="mt-6 space-y-4">
            {saved.loaded && saved.items.length === 0 && (
              <p className="rounded-2xl border border-dashed border-black/20 bg-white p-6 text-ink/70">
                Your list is empty. Open an opportunity and press “Add to my list”.
              </p>
            )}
            {[...saved.items]
              .sort((a, b) => (a.requirements.deadline ?? "9999").localeCompare(b.requirements.deadline ?? "9999"))
              .map((s) => (
                <MyListTracker
                  key={s.opportunity.id}
                  item={s}
                  freshResult={freshById.get(s.opportunity.id) ?? s}
                  today={today}
                  onStatusChange={(status) => saved.setStatus(s.opportunity.id, status)}
                  onToggleChecklist={(idx) => saved.toggleChecklist(s.opportunity.id, idx)}
                  onRemove={() => saved.remove(s.opportunity.id)}
                />
              ))}
          </div>
        )}

        {tab !== "profile" && (
          <div ref={checkBoxRef} id="check-opportunity" className="mt-8 scroll-mt-4">
            <CheckBox saved={saved} profile={profile} />
          </div>
        )}
      </main>
    </div>
  );
}
