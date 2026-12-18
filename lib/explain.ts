// Template explanation and next steps (no AI). Used on the dashboard, and as
// the fallback when the Gemini API is unavailable.

import { formatDate } from "./dates";
import type { Requirements, RuleKey, Verdict } from "./types";

const RULE_NAMES: Record<RuleKey, string> = {
  deadline: "the deadline",
  country: "who can apply by country",
  educationLevel: "the education level needed",
  field: "the field of study",
  grade: "the minimum grade",
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function templateExplanation(verdict: Verdict, title: string): string {
  const fails = verdict.rules.filter((r) => r.status === "fail");
  const missing = verdict.rules.filter((r) => r.status === "missing");
  if (verdict.status === "eligible") {
    return `You meet every rule we could check for ${title}.`;
  }
  if (verdict.status === "not_eligible") {
    const onlyDeadline = fails.length === 1 && fails[0].key === "deadline";
    if (onlyDeadline) return `You would have qualified, but this opportunity has closed. ${fails[0].reason}`;
    return `You do not qualify: ${fails.map((f) => lowerFirst(f.reason.replace(/\.$/, ""))).join("; ")}.`;
  }
  return `We cannot decide yet because the listing does not state ${missing.map((m) => RULE_NAMES[m.key]).join(", ")}.`;
}

export function templateNextSteps(verdict: Verdict, req: Requirements, title: string): string[] {
  const fails = verdict.rules.filter((r) => r.status === "fail");
  const missing = verdict.rules.filter((r) => r.status === "missing");

  if (verdict.status === "eligible") {
    const docs = req.otherRequirements.slice(0, 3);
    return [
      docs.length > 0 ? `Prepare what they ask for: ${docs.join(", ")}.` : "Prepare your CV and a short personal statement.",
      `Submit before ${formatDate(req.deadline)}. Aim to finish a few days early.`,
      "Add it to your list so the deadline stays in front of you.",
    ];
  }

  if (verdict.status === "not_eligible") {
    if (fails.length === 1 && fails[0].key === "deadline") {
      return [
        "Skip it for now. This round has closed.",
        `Watch for the next round of ${title}; many open again at the same time each year.`,
        "Add similar open opportunities to your list instead.",
      ];
    }
    return [
      "Skip this one and save your time for things you qualify for.",
      `Look for similar opportunities that accept your ${fails.map((f) => RULE_NAMES[f.key].replace(/^the |^who can apply by /, "")).join(" and ")}.`,
      "If you think the listing is wrong, check the official page before deciding.",
    ];
  }

  const names = missing.map((m) => RULE_NAMES[m.key]).join(" and ");
  return [
    `Find the official page or contact the organiser to confirm ${names}.`,
    "Paste the fuller listing into “Check an opportunity” to check it again.",
    "Be careful with listings that hide key details; confirm before sharing personal data.",
  ];
}
