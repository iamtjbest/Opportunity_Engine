"use client";

import { useState } from "react";
import type { CheckResult, PublicUser } from "@/lib/types";
import { VerdictCard } from "./VerdictCard";
import type { useSavedList } from "./useSavedList";

type Saved = ReturnType<typeof useSavedList>;

const EXAMPLE_LINK = "https://example.com/nigeria-digital-builders-fellowship-2027";
const EXAMPLE_TEXT =
  "Nigeria Digital Builders Fellowship 2027 by Sahel Tech Foundation (sample). A 16-week paid fellowship for Nigerian undergraduates in 200L to 400L studying Computer Science, Computer Engineering, or Software Engineering. Minimum CGPA of 3.5 on a 5.0 scale. Must know Python or JavaScript. Deadline: 28 February 2027. Submit your CV and GitHub link.";

export default function CheckBox({ saved, profile }: { saved: Saved; profile?: PublicUser }) {
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);

  const activeStep = loading ? 2 : result ? 3 : 1;

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          link,
          profileEdits: profile
            ? {
                educationLevel: profile.educationLevel,
                fieldOfStudy: profile.fieldOfStudy,
                cgpa: profile.cgpa,
                cgpaScale: profile.cgpaScale,
                state: profile.state,
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult(data as CheckResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function fillExample() {
    setLink(EXAMPLE_LINK);
    setText(EXAMPLE_TEXT);
    setError(null);
    setResult(null);
  }

  const steps = [
    { num: 1, title: "Paste", desc: "Add link or text" },
    { num: 2, title: "Opzy reads it", desc: "Extracts rules" },
    { num: 3, title: "Your verdict", desc: "Matches profile" },
  ];

  return (
    <section className="rounded-2xl border-2 border-primary/30 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Found one we missed?</h2>
          <p className="mt-1 text-ink/70">
            Paste a link or the listing text. Opzy reads it, checks it against your profile and tells you if you qualify.
          </p>
        </div>
        <button
          type="button"
          onClick={fillExample}
          disabled={loading}
          className="rounded-xl border border-primary/40 bg-primary/5 px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
        >
          Try an example
        </button>
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-3" aria-label="How checking works">
        {steps.map((s) => {
          const isCurrent = activeStep === s.num;
          const isDone = activeStep > s.num;
          return (
            <li
              key={s.num}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                isCurrent
                  ? "border-primary bg-primary/10 text-ink"
                  : isDone
                    ? "border-eligible/30 bg-eligible/5 text-ink"
                    : "border-black/10 bg-bg text-ink/70"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isCurrent
                    ? "bg-primary text-white"
                    : isDone
                      ? "bg-eligible text-white"
                      : "bg-black/10 text-ink/70"
                }`}
              >
                {s.num}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight">{s.title}</span>
                <span className="block text-xs text-ink/65">{s.desc}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={check} className="mt-4">
        <label htmlFor="opp-link" className="block text-sm font-semibold">
          Link (optional)
        </label>
        <input
          id="opp-link"
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
          className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
        />

        <label htmlFor="opp-text" className="mt-3 block text-sm font-semibold">
          Listing text
        </label>
        <textarea
          id="opp-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={15000}
          placeholder="e.g. Applications are open for the 2027 … Scholarship. Open to Nigerian undergraduates in 200L–400L studying Engineering with a minimum CGPA of 3.5/5.0. Deadline: 28 February 2027."
          className="mt-1 w-full rounded-xl border border-black/20 p-4 text-base"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading || text.trim().length < 30}
            className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check if I qualify"}
          </button>
          {(text || link || result) && !loading && (
            <button
              type="button"
              onClick={() => {
                setText("");
                setLink("");
                setResult(null);
                setError(null);
              }}
              className="font-semibold text-ink/70 underline"
            >
              Clear
            </button>
          )}
          {loading && <span className="text-ink/70">Reading the requirements…</span>}
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-not-eligible/10 px-4 py-3 font-medium text-not-eligible">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-bg px-4 py-2.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-ink">How Opzy decided:</span>
              <span className="text-ink/80">AI read the listing</span>
              <span aria-hidden="true" className="text-ink/40">→</span>
              <span className="text-ink/80">Your rules checked the profile</span>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                result.source === "fallback"
                  ? "bg-missing/15 text-missing"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {result.source === "fallback" ? "Fallback mode" : "AI mode"}
            </span>
          </div>

          <VerdictCard
            result={result}
            saved={saved.isSaved(result.opportunity.id)}
            onSave={() => saved.add(result)}
            onRemove={() => saved.remove(result.opportunity.id)}
          />

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-black/10 bg-bg px-4 py-3">
            {saved.isSaved(result.opportunity.id) ? (
              <span className="rounded-xl bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                ✓ In my list
              </span>
            ) : (
              <button
                type="button"
                onClick={() => saved.add(result)}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Add to my list
              </button>
            )}
            {result.opportunity.sourceUrl && (
              <a
                href={result.opportunity.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
              >
                View and apply
              </a>
            )}
          </div>

          <details className="rounded-xl bg-black/5 p-4 text-sm">
            <summary className="cursor-pointer font-semibold">See extracted requirements (JSON)</summary>
            <p className="mt-2 text-ink/70">You can paste this into data/opportunities.json as the &quot;requirements&quot; of a new listing.</p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs">{JSON.stringify(result.requirements, null, 2)}</pre>
          </details>
        </div>
      )}
    </section>
  );
}
