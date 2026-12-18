"use client";

import { useMemo, useState } from "react";
import { formatDate } from "@/lib/dates";
import type { CheckResult, PublicUser, VerdictStatus } from "@/lib/types";
import { VERDICT_LABEL } from "@/lib/verdict";
import CheckBox from "@/components/CheckBox";
import { VerdictBadge } from "@/components/VerdictBadge";
import { VerdictCard } from "@/components/VerdictCard";
import { useSavedList } from "@/components/useSavedList";

export type DashboardItem = {
  meta: { location: string; source: string; summary: string };
  result: CheckResult;
};

const ORDER: Record<VerdictStatus, number> = { eligible: 0, missing_info: 1, not_eligible: 2 };
type Filter = "all" | VerdictStatus;

export default function Dashboard({ user, items, today }: { user: PublicUser; items: DashboardItem[]; today: string }) {
  const [tab, setTab] = useState<"opportunities" | "list">("opportunities");
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const saved = useSavedList(user.id);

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

  // For saved dashboard items, show the fresh verdict (deadlines move); pasted ones use the saved snapshot.
  const freshById = useMemo(() => new Map(items.map((i) => [i.result.opportunity.id, i.result])), [items]);

  const grade = `${user.cgpa.toFixed(2)}/${user.cgpaScale.toFixed(1)}`;

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <section className="rounded-2xl border border-black/10 bg-white p-5">
        <h1 className="text-2xl font-bold">Hi {user.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-ink/70">
          Checked against your profile on {formatDate(today)}:
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {[
            `${user.city}, ${user.state}, ${user.country}`,
            user.educationLevel === "undergraduate" ? `${user.yearOfStudy}00L undergraduate` : `Graduate (${user.graduationYear})`,
            user.fieldOfStudy,
            `CGPA ${grade}${user.gradeClass ? ` · ${user.gradeClass}` : ""}`,
          ].map((t) => (
            <li key={t} className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <CheckBox saved={saved} />
      </div>

      <div className="mt-8 flex gap-2 border-b border-black/10" role="tablist">
        {(
          [
            ["opportunities", `Opportunities (${items.length})`],
            ["list", `My list (${saved.items.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-4 px-4 py-3 text-base font-bold ${tab === key ? "border-primary text-primary" : "border-transparent text-ink/60 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "opportunities" && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["all", "eligible", "missing_info", "not_eligible"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${filter === f ? "border-ink bg-ink text-white" : "border-black/20 bg-white hover:bg-black/5"}`}
              >
                {f === "all" ? `All (${items.length})` : `${VERDICT_LABEL[f]} (${counts[f]})`}
              </button>
            ))}
          </div>

          <ul className="mt-4 space-y-4">
            {visible.map(({ meta, result }) => {
              const id = result.opportunity.id;
              const open = openId === id;
              return (
                <li key={id} className="rounded-2xl border border-black/10 bg-white">
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold uppercase tracking-wide text-primary">{result.opportunity.type}</p>
                      <h2 className="text-lg font-bold leading-snug">{result.opportunity.title}</h2>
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
        </>
      )}

      {tab === "list" && (
        <div className="mt-4 space-y-4">
          {saved.loaded && saved.items.length === 0 && (
            <p className="rounded-2xl border border-dashed border-black/20 bg-white p-6 text-ink/70">
              Your list is empty. Open an opportunity and press “Add to my list”.
            </p>
          )}
          {[...saved.items]
            .map((s) => freshById.get(s.opportunity.id) ?? s)
            .sort((a, b) => (a.requirements.deadline ?? "9999").localeCompare(b.requirements.deadline ?? "9999"))
            .map((r) => (
              <VerdictCard key={r.opportunity.id} result={r} saved onSave={() => {}} onRemove={() => saved.remove(r.opportunity.id)} />
            ))}
        </div>
      )}
    </main>
  );
}
