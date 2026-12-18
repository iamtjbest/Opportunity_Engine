"use client";

import { useState } from "react";
import type { CheckResult, PublicUser } from "@/lib/types";
import { VerdictCard } from "./VerdictCard";
import type { useSavedList } from "./useSavedList";

type Saved = ReturnType<typeof useSavedList>;

export default function CheckBox({ saved, profile }: { saved: Saved; profile?: PublicUser }) {
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);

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

  return (
    <section className="rounded-2xl border-2 border-primary/30 bg-white p-5">
      <h2 className="text-xl font-bold">Check an opportunity</h2>
      <p className="mt-1 text-ink/70">Paste the text from WhatsApp, X, LinkedIn or a blog. Opzy reads the rules and checks them against your profile.</p>
      <form onSubmit={check} className="mt-4">
        <label htmlFor="opp-text" className="sr-only">
          Opportunity text
        </label>
        <textarea
          id="opp-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={15000}
          placeholder="e.g. Applications are open for the 2027 … Scholarship. Open to Nigerian undergraduates in 200L–400L studying Engineering with a minimum CGPA of 3.5/5.0. Deadline: 28 February 2027."
          className="w-full rounded-xl border border-black/20 p-4 text-base"
        />
        <label htmlFor="opp-link" className="mt-3 block text-sm font-semibold">
          Link (optional, for your list)
        </label>
        <input
          id="opp-link"
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
          className="mt-1 w-full rounded-xl border border-black/20 px-4 py-2.5 text-base"
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading || text.trim().length < 30}
            className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check if I qualify"}
          </button>
          {(text || result) && !loading && (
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
          <VerdictCard result={result} saved={saved.isSaved(result.opportunity.id)} onSave={() => saved.add(result)} onRemove={() => saved.remove(result.opportunity.id)} />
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
