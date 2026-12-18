// The verdict engine. Plain code, no AI.
// It compares structured requirements with a profile and decides the verdict.
//
// Rules checked: deadline, country (and state), education level, field, grade.
// - Any rule that fails            -> Not eligible
// - Else, any IMPORTANT rule null  -> Missing info   (important = deadline, country, education level)
// - Else                           -> Eligible
// Field and grade are only restrictions when the listing states them;
// if not stated they show as "info" and do not block.

import { daysBetween, formatDate, isISODate } from "./dates";
import type {
  EducationLevel,
  MinGrade,
  Requirements,
  RuleResult,
  UserProfile,
  Verdict,
  VerdictStatus,
} from "./types";

type Profile = Omit<UserProfile, "password" | "email" | "id"> & Partial<Pick<UserProfile, "id">>;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9:. ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// ---------- Deadline ----------
export function checkDeadline(deadline: string | null, today: string): RuleResult {
  const label = "Deadline";
  if (!deadline || !isISODate(deadline)) {
    return { key: "deadline", label, status: "missing", reason: "The listing does not give a clear deadline." };
  }
  const left = daysBetween(today, deadline);
  if (left < 0) {
    const ago = -left;
    return {
      key: "deadline",
      label,
      status: "fail",
      reason: `Closed on ${formatDate(deadline)} (${ago} day${ago === 1 ? "" : "s"} ago).`,
    };
  }
  if (left === 0) return { key: "deadline", label, status: "pass", reason: `Closes today, ${formatDate(deadline)}. Apply now.` };
  if (left <= 14) {
    return { key: "deadline", label, status: "pass", reason: `Closes ${formatDate(deadline)}: only ${left} day${left === 1 ? "" : "s"} left.` };
  }
  return { key: "deadline", label, status: "pass", reason: `Open until ${formatDate(deadline)} (${left} days left).` };
}

// ---------- Country / state ----------
const OPEN_TO_ALL = ["any", "all", "all countries", "any country", "worldwide", "global", "international", "open to all"];

const REGION_MEMBERS: Record<string, string[]> = {
  africa: ["nigeria", "ghana", "kenya", "south africa", "egypt", "rwanda", "uganda", "tanzania", "senegal", "ethiopia", "cameroon", "cote d ivoire", "zambia", "zimbabwe", "morocco", "benin", "togo", "niger", "mali", "sierra leone", "liberia", "gambia", "burkina faso"],
  "african countries": [],
  "sub saharan africa": ["nigeria", "ghana", "kenya", "south africa", "rwanda", "uganda", "tanzania", "senegal", "ethiopia", "cameroon", "cote d ivoire", "zambia", "zimbabwe", "benin", "togo", "niger", "mali", "sierra leone", "liberia", "gambia", "burkina faso"],
  "west africa": ["nigeria", "ghana", "senegal", "cote d ivoire", "benin", "togo", "niger", "mali", "sierra leone", "liberia", "gambia", "burkina faso", "guinea", "cape verde"],
  ecowas: ["nigeria", "ghana", "senegal", "cote d ivoire", "benin", "togo", "niger", "mali", "sierra leone", "liberia", "gambia", "burkina faso", "guinea", "cape verde"],
  "developing countries": ["nigeria", "ghana", "kenya", "rwanda", "uganda", "tanzania", "senegal", "ethiopia", "cameroon", "benin", "togo", "niger", "mali", "sierra leone", "liberia", "gambia", "burkina faso", "india", "pakistan", "bangladesh"],
  commonwealth: ["nigeria", "ghana", "kenya", "south africa", "rwanda", "uganda", "tanzania", "cameroon", "zambia", "sierra leone", "gambia", "india", "pakistan", "bangladesh", "united kingdom", "canada", "australia"],
};
REGION_MEMBERS["african countries"] = REGION_MEMBERS.africa;

export function countryMatches(allowed: string, userCountry: string): boolean {
  const a = norm(allowed);
  const u = norm(userCountry);
  if (OPEN_TO_ALL.includes(a)) return true;
  if (a === u) return true;
  const members = REGION_MEMBERS[a];
  return !!members && members.includes(u);
}

const normState = (s: string) => {
  const n = norm(s).replace(/ state$/, "");
  return n === "abuja" || n === "federal capital territory" ? "fct" : n;
};

export function checkLocation(req: Requirements, profile: Profile): RuleResult {
  const label = "Country";
  const countries = req.allowedCountries;
  if (!countries || countries.length === 0) {
    return { key: "country", label, status: "missing", reason: "The listing does not say which countries can apply." };
  }
  const countryOk = countries.some((c) => countryMatches(c, profile.country));
  if (!countryOk) {
    return {
      key: "country",
      label,
      status: "fail",
      reason: `Open to ${countries.join(", ")}. You are in ${profile.country}.`,
    };
  }
  const states = req.allowedStates;
  if (states && states.length > 0) {
    const stateOk = states.some((s) => normState(s) === normState(profile.state));
    if (!stateOk) {
      return {
        key: "country",
        label: "Country / state",
        status: "fail",
        reason: `Only for ${states.join(", ")} State. You live in ${profile.state} State.`,
      };
    }
    return {
      key: "country",
      label: "Country / state",
      status: "pass",
      reason: `Open to ${states.join(", ")} State residents, and you live in ${profile.state}.`,
    };
  }
  const openToAll = countries.some((c) => OPEN_TO_ALL.includes(norm(c)));
  return {
    key: "country",
    label,
    status: "pass",
    reason: openToAll
      ? "Open to applicants from any country."
      : countries.some((c) => norm(c) === norm(profile.country))
        ? `Open to applicants in ${countries.join(", ")}. You are in ${profile.country}.`
        : `Open to ${countries.join(", ")}, which includes ${profile.country}.`,
  };
}

// ---------- Education level ----------
const LEVEL_LABEL: Record<EducationLevel, string> = {
  secondary: "secondary school students",
  undergraduate: "undergraduates",
  graduate: "graduates",
  postgraduate: "postgraduate students",
};

export function checkEducation(levels: EducationLevel[] | null, profile: Profile): RuleResult {
  const label = "Education level";
  if (!levels || levels.length === 0) {
    return { key: "educationLevel", label, status: "missing", reason: "The listing does not say what education level is needed." };
  }
  const wanted = levels.map((l) => LEVEL_LABEL[l]).join(" or ");
  const you =
    profile.educationLevel === "undergraduate" && profile.yearOfStudy
      ? `a ${profile.yearOfStudy}00L undergraduate`
      : `a ${profile.educationLevel === "graduate" ? "graduate" : LEVEL_LABEL[profile.educationLevel]}`;
  if (levels.includes(profile.educationLevel)) {
    return { key: "educationLevel", label, status: "pass", reason: `For ${wanted}. You are ${you}.` };
  }
  return { key: "educationLevel", label, status: "fail", reason: `Only for ${wanted}. You are ${you}.` };
}

// ---------- Field of study ----------
const ANY_FIELD = ["any", "all", "any field", "any discipline", "all disciplines", "any course", "all fields", "any degree"];

const FIELD_GROUPS: Record<string, string[]> = {
  engineering: ["engineering"],
  stem: ["engineering", "computer", "science", "mathematics", "statistics", "physics", "chemistry", "biology", "technology", "software", "information"],
  computing: ["computer", "software", "information technology", "cyber", "data science"],
  "social science": ["economics", "sociology", "political", "psychology", "geography", "social", "policy", "development", "international relations"],
  business: ["business", "accounting", "finance", "economics", "management", "marketing", "banking", "actuarial"],
  "humanities": ["history", "english", "literature", "philosophy", "languages", "religion", "linguistics"],
};

export function fieldMatches(accepted: string, userField: string): boolean {
  const a = norm(accepted);
  const u = norm(userField);
  if (!a) return false;
  if (ANY_FIELD.includes(a)) return true;
  if (u.includes(a) || a.includes(u)) return true;
  const key = a.replace(/s$/, "");
  const group = FIELD_GROUPS[key] ?? FIELD_GROUPS[a];
  return !!group && group.some((k) => u.includes(k));
}

export function checkField(fields: string[] | null, profile: Profile): RuleResult {
  const label = "Field of study";
  if (!fields || fields.length === 0) {
    return { key: "field", label, status: "info", reason: "No field of study requirement stated." };
  }
  if (fields.some((f) => ANY_FIELD.includes(norm(f)))) {
    return { key: "field", label, status: "pass", reason: "Open to all fields of study." };
  }
  const ok = fields.some((f) => fieldMatches(f, profile.fieldOfStudy));
  return {
    key: "field",
    label,
    status: ok ? "pass" : "fail",
    reason: ok
      ? `Accepts ${fields.join(", ")}, and you study ${profile.fieldOfStudy}.`
      : `Only for ${fields.join(", ")}. You study ${profile.fieldOfStudy}.`,
  };
}

// ---------- Grade ----------
// Degree classes ranked. Fraction = lower bound on a 5.0 scale (Nigerian NUC bands).
const CLASSES: { rank: number; name: string; patterns: RegExp; fraction: number }[] = [
  { rank: 4, name: "First Class", patterns: /first|1st|distinction/, fraction: 4.5 / 5 },
  { rank: 3, name: "Second Class Upper", patterns: /second class upper|2:1|2\.1|upper second|2nd class upper|2 1/, fraction: 3.5 / 5 },
  { rank: 2, name: "Second Class Lower", patterns: /second class lower|2:2|2\.2|lower second|2nd class lower|2 2/, fraction: 2.4 / 5 },
  { rank: 1, name: "Third Class", patterns: /third|3rd/, fraction: 1.5 / 5 },
  { rank: 0, name: "Pass", patterns: /^pass$/, fraction: 1.0 / 5 },
];

export function classFromText(text: string | null): (typeof CLASSES)[number] | null {
  if (!text) return null;
  const t = text.toLowerCase();
  // check lower before upper is not needed: upper/lower patterns are specific
  for (const c of CLASSES) {
    if (c.name === "Second Class Upper" && c.patterns.test(t)) return c;
  }
  for (const c of CLASSES) if (c.patterns.test(t)) return c;
  return null;
}

function classFromFraction(f: number) {
  return CLASSES.find((c) => f >= c.fraction) ?? CLASSES[CLASSES.length - 1];
}

export function checkGrade(min: MinGrade | null, profile: Profile): RuleResult {
  const label = "Grade";
  const yours = `${profile.cgpa.toFixed(2)}/${profile.cgpaScale.toFixed(1)}`;
  if (!min || (min.cgpa == null && !min.classification)) {
    return { key: "grade", label, status: "info", reason: "No minimum grade stated." };
  }

  // Numeric minimum (e.g. 3.5/5.0)
  if (min.cgpa != null) {
    const scale = min.scale ?? profile.cgpaScale;
    const assumed = min.scale == null ? ` (assuming a ${scale.toFixed(1)} scale)` : "";
    const needFraction = min.cgpa / scale;
    const yourFraction = profile.cgpa / profile.cgpaScale;
    const ok = yourFraction + 1e-9 >= needFraction;
    const sameScale = scale === profile.cgpaScale;
    const converted = sameScale ? "" : `, about ${(needFraction * profile.cgpaScale).toFixed(2)} on your ${profile.cgpaScale.toFixed(1)} scale`;
    return {
      key: "grade",
      label,
      status: ok ? "pass" : "fail",
      reason: `Needs at least ${min.cgpa.toFixed(2)}/${scale.toFixed(1)}${assumed}${converted}. Yours is ${yours}.`,
    };
  }

  // Class minimum (e.g. Second Class Upper)
  const need = classFromText(min.classification);
  if (!need) {
    return { key: "grade", label, status: "info", reason: `Grade requirement unclear ("${min.classification}"). Check the listing.` };
  }
  const your = classFromText(profile.gradeClass) ?? classFromFraction(profile.cgpa / profile.cgpaScale);
  const ok = your.rank >= need.rank;
  return {
    key: "grade",
    label,
    status: ok ? "pass" : "fail",
    reason: `Needs at least ${need.name}. You have ${your.name} (${yours}).`,
  };
}

// ---------- Overall ----------
export function decide(rules: RuleResult[]): VerdictStatus {
  if (rules.some((r) => r.status === "fail")) return "not_eligible";
  if (rules.some((r) => r.status === "missing")) return "missing_info";
  return "eligible";
}

export function evaluate(req: Requirements, profile: Profile, today: string): Verdict {
  const rules: RuleResult[] = [
    checkDeadline(req.deadline, today),
    checkLocation(req, profile),
    checkEducation(req.educationLevels, profile),
    checkField(req.fields, profile),
    checkGrade(req.minGrade, profile),
  ];
  return { status: decide(rules), rules, otherRequirements: req.otherRequirements ?? [] };
}

export const VERDICT_LABEL: Record<VerdictStatus, string> = {
  eligible: "Eligible",
  not_eligible: "Not eligible",
  missing_info: "Missing info",
};

export interface DashboardStats {
  eligible: number;
  missingInfo: number;
  closingSoon: number;
}

/** Counts Eligible, Missing info, and open deadlines closing within 30 days. */
export function computeStats(
  items: { verdict: Pick<Verdict, "status">; requirements: Pick<Requirements, "deadline"> }[],
  today: string,
): DashboardStats {
  let eligible = 0;
  let missingInfo = 0;
  let closingSoon = 0;
  for (const item of items) {
    if (item.verdict.status === "eligible") eligible++;
    else if (item.verdict.status === "missing_info") missingInfo++;
    const d = item.requirements.deadline;
    if (d && isISODate(d)) {
      const left = daysBetween(today, d);
      if (left >= 0 && left <= 30) closingSoon++;
    }
  }
  return { eligible, missingInfo, closingSoon };
}
