"use client";

import { formatDate } from "@/lib/dates";
import type { CheckResult } from "@/lib/types";
import { RuleIcon, VerdictBadge } from "./VerdictBadge";

const SOURCE_NOTE: Record<CheckResult["source"], string | null> = {
  template: null,
  ai: "Requirements extracted and explained by Gemini. Verdict decided by Opzy's rule checker.",
  fallback: "Fallback mode: AI was unavailable, so requirements were read with simple keyword matching. Double-check them.",
};

type Props = {
  result: CheckResult;
  saved: boolean;
  onSave: () => void;
  onRemove?: () => void;
};

export function VerdictCard({ result, saved, onSave, onRemove }: Props) {
  const { verdict, requirements } = result;
  const sourceNote = result.note ?? SOURCE_NOTE[result.source];

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6" aria-label={`Verdict for ${result.opportunity.title}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-ink/60">Your verdict</p>
          <h3 className="text-xl font-bold leading-snug">{result.opportunity.title}</h3>
          <p className="text-ink/70">{result.opportunity.organisation}</p>
        </div>
        <VerdictBadge status={verdict.status} size="lg" />
      </div>

      <p className="mt-4 text-lg leading-relaxed">{result.explanation}</p>

      <h4 className="mt-5 font-bold">Rules checked</h4>
      <ul className="mt-2 divide-y divide-black/5">
        {verdict.rules.map((r) => (
          <li key={r.key} className="flex gap-3 py-2.5">
            <RuleIcon status={r.status} />
            <div>
              <p className="font-semibold">{r.label}</p>
              <p className="text-ink/80">{r.reason}</p>
            </div>
          </li>
        ))}
      </ul>

      {verdict.otherRequirements.length > 0 && (
        <>
          <h4 className="mt-4 font-bold">Also required (check yourself)</h4>
          <ul className="mt-1 list-disc pl-6 text-ink/80">
            {verdict.otherRequirements.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </>
      )}

      <h4 className="mt-5 font-bold">Next steps</h4>
      <ol className="mt-2 space-y-2">
        {result.nextSteps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {saved ? (
          <>
            <span className="rounded-xl bg-primary/10 px-4 py-2.5 font-semibold text-primary">✓ In my list</span>
            {onRemove && (
              <button type="button" onClick={onRemove} className="rounded-xl px-4 py-2.5 font-semibold text-ink/70 underline hover:text-ink">
                Remove
              </button>
            )}
          </>
        ) : (
          <button type="button" onClick={onSave} className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
            Add to my list
          </button>
        )}
        {result.opportunity.sourceUrl && (
          <a
            href={result.opportunity.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-primary px-4 py-2.5 font-semibold text-primary hover:bg-primary hover:text-white"
          >
            View and apply
          </a>
        )}
        <span className="text-sm text-ink/60">Deadline: {formatDate(requirements.deadline)}</span>
      </div>

      {sourceNote && (
        <p className={`mt-4 rounded-xl px-4 py-2.5 text-sm ${result.source === "fallback" ? "bg-missing/10 font-medium text-missing" : "bg-black/5 text-ink/70"}`}>
          {sourceNote}
        </p>
      )}
    </section>
  );
}
