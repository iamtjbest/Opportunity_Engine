"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/dates";
import { templateExplanation, templateNextSteps } from "@/lib/explain";
import type { IngestSummary } from "@/lib/ingest";
import { assessMatch, rankMatches, type MatchAssessment } from "@/lib/matching";
import type { CheckResult, NotificationCadence, Opportunity, PublicUser, Verdict, VerdictStatus } from "@/lib/types";
import { computeStats, evaluate, VERDICT_LABEL } from "@/lib/verdict";
import CheckBox from "@/components/CheckBox";
import MyListTracker from "@/components/MyListTracker";
import ProfilePanel from "@/components/ProfilePanel";
import { VerdictBadge } from "@/components/VerdictBadge";
import { VerdictCard } from "@/components/VerdictCard";
import { useFeedPrefs } from "@/components/useFeedPrefs";
import { useProfile } from "@/components/useProfile";
import { useSavedList } from "@/components/useSavedList";

export type DashboardItem = {
  meta: { location: string; source: string; summary: string };
  result: CheckResult;
  verdict: Verdict;
  match: MatchAssessment;
};

type Filter = "all" | VerdictStatus;
type Tab = "opportunities" | "list" | "profile";

const CADENCE_BADGE: Record<NotificationCadence, string> = {
  daily: "Daily matches",
  weekly: "Weekly roundup",
  urgent: "Urgent deadlines",
  off: "Alerts paused",
};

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
  const feedPrefs = useFeedPrefs(user.id);
  const [listFilter, setListFilter] = useState<"all" | "preparing" | "applied">("all");

  // Recompute all verdicts & soft-signal matches immediately whenever the active profile changes.
  const items: DashboardItem[] = useMemo(() => {
    return opportunities.map((opp) => {
      const verdict = evaluate(opp.requirements, profile, today);
      const match = assessMatch(opp, verdict, profile);
      return {
        meta: { location: opp.location, source: opp.source, summary: opp.summary },
        verdict,
        match,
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

  const sorted = useMemo(() => rankMatches(items), [items]);
  const activeItems = useMemo(
    () => sorted.filter((i) => !feedPrefs.dismissedIds.includes(i.result.opportunity.id)),
    [sorted, feedPrefs.dismissedIds],
  );
  const counts = useMemo(() => {
    const c: Record<VerdictStatus, number> = { eligible: 0, not_eligible: 0, missing_info: 0 };
    activeItems.forEach((i) => c[i.result.verdict.status]++);
    return c;
  }, [activeItems]);
  const visible = filter === "all" ? activeItems : activeItems.filter((i) => i.result.verdict.status === filter);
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
        <section className="rounded-2xl bg-primary p-5 text-white sm:p-6">
          <div className="grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/75">
                {formatDate(today)} · Personalised match
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Hi {firstName}</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                {profile.educationLevel === "undergraduate" && profile.yearOfStudy
                  ? `${profile.yearOfStudy}00L undergraduate`
                  : `${profile.educationLevel[0].toUpperCase()}${profile.educationLevel.slice(1)}`}{" "}
                · {profile.fieldOfStudy} · {profile.state}, {profile.country} · CGPA {grade}
                {profile.gradeClass ? ` (${profile.gradeClass})` : ""}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("profile")}
                  className="rounded-xl bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/25"
                >
                  Edit profile
                </button>
                <button
                  type="button"
                  onClick={() => setTab("profile")}
                  className="rounded-xl border border-white/25 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10"
                >
                  {CADENCE_BADGE[profile.notificationCadence ?? "daily"]}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTab("opportunities");
                  setFilter("eligible");
                }}
                className="rounded-xl border-l-4 border-eligible bg-white px-3.5 py-3 text-left text-ink hover:bg-bg"
              >
                <p className="text-2xl font-extrabold tabular-nums text-eligible sm:text-3xl">{stats.eligible}</p>
                <p className="mt-0.5 text-xs font-semibold text-ink/70">Eligible</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("opportunities");
                  setFilter("missing_info");
                }}
                className="rounded-xl border-l-4 border-missing bg-white px-3.5 py-3 text-left text-ink hover:bg-bg"
              >
                <p className="text-2xl font-extrabold tabular-nums text-missing sm:text-3xl">{stats.missingInfo}</p>
                <p className="mt-0.5 text-xs font-semibold text-ink/70">Missing info</p>
              </button>
              <div className="rounded-xl border-l-4 border-ink bg-white px-3.5 py-3 text-left text-ink">
                <p className="text-2xl font-extrabold tabular-nums text-ink sm:text-3xl">{stats.closingSoon}</p>
                <p className="mt-0.5 text-xs font-semibold text-ink/70">Closing ≤30d</p>
              </div>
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
                    {f === "all" ? `All (${activeItems.length})` : `${VERDICT_LABEL[f]} (${counts[f]})`}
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
            {(refreshNote || lastCollectedAt || feedPrefs.dismissedIds.length > 0) && (
              <div role="status" className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink/70">
                {refreshNote && <span className="font-medium text-ink">{refreshNote}</span>}
                {lastCollectedAt && (
                  <span>
                    Last collected at:{" "}
                    {new Date(lastCollectedAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                )}
                {feedPrefs.dismissedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={feedPrefs.restoreAll}
                    className="font-semibold text-primary underline"
                  >
                    Restore {feedPrefs.dismissedIds.length} dismissed
                  </button>
                )}
              </div>
            )}

            <ul className="mt-4 space-y-4">
              {visible.map(({ meta, result, match }) => {
                const id = result.opportunity.id;
                const open = openId === id;
                const opp = opportunities.find((o) => o.id === id);
                const isRemotive = opp?.origin === "collected" && opp.source === "Remotive";
                const fb = feedPrefs.feedbackById[id];
                return (
                  <li key={id} className="rounded-2xl border border-black/10 bg-white">
                    <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{result.opportunity.type}</p>
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                            {match.label} · {match.score}%
                          </span>
                          {isRemotive ? (
                            <a
                              href="https://remotive.com"
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-semibold text-ink/75 underline"
                            >
                              via Remotive
                            </a>
                          ) : (
                            <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium text-ink/60">
                              Sample listing
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1 text-lg font-bold leading-snug">{result.opportunity.title}</h2>
                        <p className="text-ink/70">{result.opportunity.organisation}</p>
                        <p className="mt-2 rounded-xl bg-bg px-3.5 py-2 text-sm text-ink/90">
                          <strong className="font-semibold">Why this matched:</strong> {match.whyMatched}
                        </p>
                        {match.matchedSignals.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {match.matchedSignals.map((sig) => (
                              <span key={sig} className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium text-ink/70">
                                {sig}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="mt-2 text-ink/80">{meta.summary}</p>
                        <p className="mt-2 text-sm text-ink/60">
                          Deadline: <strong className="text-ink">{formatDate(result.requirements.deadline)}</strong> · {meta.location} · Seen on: {meta.source}
                        </p>
                      </div>
                      <VerdictBadge status={result.verdict.status} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/5 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => setOpenId(open ? null : id)}
                          aria-expanded={open}
                          className="rounded-xl border border-primary px-4 py-2 font-semibold text-primary hover:bg-primary hover:text-white"
                        >
                          {open ? "Hide details" : "View details"}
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
                          <span className="text-sm font-semibold text-primary">✓ Saved</span>
                        ) : (
                          <button onClick={() => saved.add(result)} className="text-sm font-semibold text-ink/70 underline hover:text-ink">
                            Save
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => feedPrefs.dismiss(id)}
                          className="text-sm font-medium text-ink/55 hover:text-ink"
                        >
                          Dismiss
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink/70">
                        <span>Helpful?</span>
                        <button
                          type="button"
                          onClick={() => feedPrefs.setFeedback(id, { relevant: fb?.relevant === true ? null : true })}
                          aria-pressed={fb?.relevant === true}
                          className={`rounded-lg border px-2 py-1 font-semibold ${
                            fb?.relevant === true ? "border-eligible bg-eligible/10 text-eligible" : "border-black/15 hover:bg-black/5"
                          }`}
                        >
                          Relevant
                        </button>
                        <button
                          type="button"
                          onClick={() => feedPrefs.setFeedback(id, { relevant: fb?.relevant === false ? null : false })}
                          aria-pressed={fb?.relevant === false}
                          className={`rounded-lg border px-2 py-1 font-semibold ${
                            fb?.relevant === false ? "border-not-eligible bg-not-eligible/10 text-not-eligible" : "border-black/15 hover:bg-black/5"
                          }`}
                        >
                          Not relevant
                        </button>
                      </div>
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
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", `All saved (${saved.items.length})`],
                  ["preparing", `Preparing (${saved.items.filter((i) => i.status === "preparing").length})`],
                  ["applied", `Applications (${saved.items.filter((i) => i.status === "applied").length})`],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setListFilter(k)}
                  aria-pressed={listFilter === k}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                    listFilter === k ? "border-ink bg-ink text-white" : "border-black/20 bg-white hover:bg-black/5"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {saved.loaded && saved.items.length === 0 && (
              <p className="rounded-2xl border border-dashed border-black/20 bg-white p-6 text-ink/70">
                Your list is empty. Open an opportunity and press “Save”.
              </p>
            )}
            {[...saved.items]
              .filter((s) => listFilter === "all" || s.status === listFilter)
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
