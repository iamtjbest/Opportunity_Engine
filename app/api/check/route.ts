// The one AI server route. POST { text } -> CheckResult
// 1. Gemini extracts requirements as JSON (null when not stated).
// 2. Plain code decides the verdict.
// 3. Gemini writes the explanation and next steps.
// If Gemini is unavailable, falls back to keyword extraction + template text (clearly labelled).

import { NextResponse } from "next/server";
import { toPublicUser } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { templateExplanation, templateNextSteps } from "@/lib/explain";
import { explainWithGemini, extractWithGemini, hasGeminiKey } from "@/lib/gemini";
import { heuristicExtract } from "@/lib/heuristic";
import { mergeProfile } from "@/lib/profile";
import { sanitizeMeta, sanitizeRequirements } from "@/lib/sanitize";
import { getCurrentUser } from "@/lib/session";
import type { CheckResult, ResultSource } from "@/lib/types";
import { evaluate } from "@/lib/verdict";

export const runtime = "nodejs";
export const maxDuration = 60;

const MIN_LEN = 30;
const MAX_LEN = 15_000;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  let text = "";
  let link: string | null = null;
  let profileEdits: unknown = null;
  try {
    const body = (await req.json()) as { text?: unknown; link?: unknown; profileEdits?: unknown };
    text = typeof body.text === "string" ? body.text.trim() : "";
    link = typeof body.link === "string" && /^https?:\/\//i.test(body.link.trim()) ? body.link.trim().slice(0, 500) : null;
    profileEdits = body.profileEdits ?? null;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const activeUser = profileEdits ? mergeProfile(user, profileEdits) : user;
  if (text.length < MIN_LEN) {
    return NextResponse.json({ error: "Paste the full opportunity text (at least a few sentences)." }, { status: 400 });
  }
  if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);

  const today = todayISO();
  let source: ResultSource = "ai";
  let note: string | undefined;
  let raw: unknown;

  if (hasGeminiKey()) {
    try {
      raw = await extractWithGemini(text, today);
    } catch (err) {
      console.error("[check] Gemini extraction failed:", err);
      source = "fallback";
      note = "Fallback mode: the AI call failed, so requirements were read with simple keyword matching. Double-check them.";
    }
  } else {
    source = "fallback";
    note = "Fallback mode: no GEMINI_API_KEY is set, so requirements were read with simple keyword matching. Double-check them.";
  }
  if (source === "fallback") raw = heuristicExtract(text, today);

  const requirements = sanitizeRequirements(raw);
  const meta = sanitizeMeta(raw);
  const verdict = evaluate(requirements, activeUser, today);

  let explanation = templateExplanation(verdict, meta.title);
  let nextSteps = templateNextSteps(verdict, requirements, meta.title);
  if (source === "ai") {
    try {
      ({ explanation, nextSteps } = await explainWithGemini(meta.title, verdict, toPublicUser(activeUser)));
    } catch (err) {
      console.error("[check] Gemini explanation failed:", err);
      note = "Requirements extracted by Gemini. The explanation uses built-in templates because the second AI call failed.";
    }
  }

  const result: CheckResult = {
    opportunity: { id: `pasted-${Date.now().toString(36)}`, ...meta, sourceUrl: link },
    requirements,
    verdict,
    explanation,
    nextSteps,
    source,
    ...(note ? { note } : {}),
  };
  return NextResponse.json(result);
}
