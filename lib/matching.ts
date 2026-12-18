// Deterministic matching & ranking model:
// 1. Hard constraints (from lib/verdict.ts) decide eligibility: eligible | missing_info | not_eligible.
// 2. Soft signals (skills, interests, experience, preferred type, location) rank within each tier.
// 3. Every match includes a plain-language explanation so the user sees WHY it matched (load-bearing for trust).

import type { Opportunity, PublicUser, Verdict, VerdictStatus } from "./types";

export interface MatchAssessment {
  score: number; // 0..100 soft-signal + eligibility score for display
  label: "Strong match" | "Good match" | "Worth checking" | "Not a fit";
  matchedSignals: string[];
  whyMatched: string;
}

const norm = (s: string) => s.toLowerCase().trim();

const TIER_BASE: Record<VerdictStatus, number> = {
  eligible: 65,
  missing_info: 40,
  not_eligible: 10,
};

export function assessMatch(opp: Opportunity, verdict: Verdict, user: PublicUser): MatchAssessment {
  const haystack = norm(
    `${opp.title} ${opp.summary} ${opp.location} ${opp.requirements.fields?.join(" ") ?? ""} ${opp.requirements.otherRequirements.join(" ")}`,
  );

  const matchedSkills = (user.skills ?? []).filter((s) => s.trim() && haystack.includes(norm(s)));
  const matchedInterests = (user.interests ?? []).filter((i) => i.trim() && haystack.includes(norm(i)));

  const expWords = (user.experience ?? "")
    .split(/[\s,.;/]+/)
    .map(norm)
    .filter((w) => w.length >= 4);
  const matchedExp = expWords.some((w) => haystack.includes(w));

  const preferredTypes = user.preferredTypes ?? [];
  const typeMatch = preferredTypes.length === 0 || preferredTypes.includes(opp.type);

  const locNorm = norm(opp.location);
  const locationMatch =
    locNorm.includes(norm(user.state)) ||
    locNorm.includes(norm(user.city)) ||
    locNorm.includes("remote") ||
    locNorm.includes(norm(user.country));

  const matchedSignals: string[] = [];
  if (matchedSkills.length > 0) matchedSignals.push(`Skills: ${matchedSkills.slice(0, 3).join(", ")}`);
  if (matchedInterests.length > 0) matchedSignals.push(`Interests: ${matchedInterests.slice(0, 2).join(", ")}`);
  if (matchedExp) matchedSignals.push("Matches your experience");
  if (preferredTypes.length > 0 && typeMatch) matchedSignals.push(`Preferred type: ${opp.type}`);
  if (locationMatch) matchedSignals.push(`Location fit: ${opp.location}`);

  let bonus = 0;
  bonus += Math.min(15, matchedSkills.length * 6);
  bonus += Math.min(8, matchedInterests.length * 4);
  if (matchedExp) bonus += 4;
  if (preferredTypes.length > 0 && typeMatch) bonus += 5;
  if (locationMatch) bonus += 3;

  const score = Math.min(100, TIER_BASE[verdict.status] + bonus);

  let label: MatchAssessment["label"];
  if (verdict.status === "not_eligible") label = "Not a fit";
  else if (verdict.status === "missing_info") label = "Worth checking";
  else if (score >= 78) label = "Strong match";
  else label = "Good match";

  const levelPhrase =
    user.educationLevel === "undergraduate"
      ? `${user.yearOfStudy ? `${user.yearOfStudy}00L ` : ""}undergraduate`
      : user.educationLevel;

  const skillPart = matchedSkills.length > 0 ? ` with ${matchedSkills.slice(0, 2).join(" and ")} experience` : "";
  const passRules = verdict.rules.filter((r) => r.status === "pass").map((r) => r.label.toLowerCase());
  const missingRules = verdict.rules.filter((r) => r.status === "missing").map((r) => r.label.toLowerCase());
  const failRules = verdict.rules.filter((r) => r.status === "fail");

  let whyMatched: string;
  if (verdict.status === "eligible") {
    whyMatched = `Recommended because you're a ${user.country}-based ${user.fieldOfStudy} ${levelPhrase}${skillPart}, and this ${opp.type} passes all checked rules (${passRules.slice(0, 3).join(", ")}).`;
  } else if (verdict.status === "missing_info") {
    whyMatched = `Shown for review: you're a ${user.fieldOfStudy} ${levelPhrase}${skillPart}, and no rule failed, though the listing omits ${missingRules.join(" and ")}.`;
  } else {
    whyMatched = `Not recommended: ${failRules[0]?.reason ?? "does not meet hard eligibility rules."}`;
  }

  return { score, label, matchedSignals, whyMatched };
}

/** Ranks opportunities: Eligible -> Missing info -> Not eligible, then by soft-signal score descending. */
export function rankMatches<T extends { verdict: Verdict; match: MatchAssessment }>(items: T[]): T[] {
  const tierRank: Record<VerdictStatus, number> = { eligible: 0, missing_info: 1, not_eligible: 2 };
  return [...items].sort((a, b) => {
    const t = tierRank[a.verdict.status] - tierRank[b.verdict.status];
    if (t !== 0) return t;
    return b.match.score - a.match.score;
  });
}
