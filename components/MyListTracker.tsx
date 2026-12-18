"use client";

import { useState } from "react";
import { formatDate } from "@/lib/dates";
import { daysLeftLabel, SAVED_STATUS_LABEL, SAVED_STATUSES } from "@/lib/tracker";
import type { CheckResult, SavedStatus } from "@/lib/types";
import { VerdictBadge } from "./VerdictBadge";
import { VerdictCard } from "./VerdictCard";
import type { SavedItem } from "./useSavedList";

type Props = {
  item: SavedItem;
  freshResult: CheckResult;
  today: string;
  onStatusChange: (status: SavedStatus) => void;
  onToggleChecklist: (index: number) => void;
  onRemove: () => void;
};

export default function MyListTracker({
  item,
  freshResult,
  today,
  onStatusChange,
  onToggleChecklist,
  onRemove,
}: Props) {
  const [showVerdict, setShowVerdict] = useState(false);
  const days = daysLeftLabel(freshResult.requirements.deadline, today);

  return (
    <article className="rounded-2xl border border-black/10 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{freshResult.opportunity.type}</p>
          <h3 className="text-lg font-bold leading-snug">{freshResult.opportunity.title}</h3>
          <p className="text-ink/70">{freshResult.opportunity.organisation}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink/70">
              Deadline: <strong className="text-ink">{formatDate(freshResult.requirements.deadline)}</strong>
            </span>
            {days && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  days.closed
                    ? "bg-not-eligible/15 text-not-eligible"
                    : days.urgent
                      ? "bg-missing/15 text-missing"
                      : "bg-primary/10 text-primary"
                }`}
              >
                {days.text}
              </span>
            )}
          </div>
        </div>
        <VerdictBadge status={freshResult.verdict.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
        <span className="text-sm font-semibold text-ink/70">Status:</span>
        {SAVED_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onStatusChange(s)}
            aria-pressed={item.status === s}
            className={`rounded-full border px-3.5 py-1 text-sm font-semibold ${
              item.status === s ? "border-primary bg-primary text-white" : "border-black/20 bg-white hover:bg-black/5"
            }`}
          >
            {SAVED_STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      <div className="mt-4 border-t border-black/5 pt-4">
        <p className="text-sm font-bold">Application checklist</p>
        {item.checklist.length === 0 ? (
          <p className="mt-1 text-sm text-ink/60">No extra requirements listed.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {item.checklist.map((c, idx) => (
              <li key={`${c.label}-${idx}`}>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={c.done}
                    onChange={() => onToggleChecklist(idx)}
                    className="h-4 w-4 rounded border-black/30 accent-primary"
                  />
                  <span className={c.done ? "text-ink/50 line-through" : "text-ink"}>{c.label}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-black/5 pt-4">
        {freshResult.opportunity.sourceUrl && (
          <a
            href={freshResult.opportunity.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            View and apply
          </a>
        )}
        <button
          type="button"
          onClick={() => setShowVerdict((v) => !v)}
          aria-expanded={showVerdict}
          className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
        >
          {showVerdict ? "Hide verdict" : "See verdict"}
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-sm font-semibold text-ink/70 underline hover:text-ink"
        >
          Remove
        </button>
      </div>

      {showVerdict && (
        <div className="mt-4 rounded-xl bg-bg p-3 sm:p-4">
          <VerdictCard result={freshResult} saved onSave={() => {}} onRemove={onRemove} />
        </div>
      )}
    </article>
  );
}
