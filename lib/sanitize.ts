// Cleans whatever the extractor (AI or heuristic) returns into strict Requirements.
// Anything malformed becomes null, so we never pass invented-looking values to the verdict engine.

import { isISODate } from "./dates";
import { EDUCATION_LEVELS, type EducationLevel, type MinGrade, type OpportunityType, type Requirements } from "./types";

const TYPES: OpportunityType[] = ["scholarship", "internship", "fellowship", "job", "other"];

function strList(v: unknown, max = 12): string[] | null {
  if (!Array.isArray(v)) return null;
  const out = v
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 120)
    .slice(0, max);
  return out.length > 0 ? out : null;
}

function num(v: unknown, min: number, max: number): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : null;
}

function grade(v: unknown): MinGrade | null {
  if (!v || typeof v !== "object") return null;
  const g = v as Record<string, unknown>;
  const cgpa = num(g.cgpa, 0.1, 10);
  let scale = num(g.scale, 1, 10);
  if (cgpa != null && scale != null && cgpa > scale) scale = null;
  const classification = typeof g.classification === "string" && g.classification.trim() ? g.classification.trim().slice(0, 60) : null;
  if (cgpa == null && !classification) return null;
  return { cgpa, scale: cgpa != null ? scale : null, classification };
}

export function sanitizeRequirements(raw: unknown): Requirements {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const levels = Array.isArray(r.educationLevels)
    ? (r.educationLevels.filter((l) => EDUCATION_LEVELS.includes(l as EducationLevel)) as EducationLevel[])
    : [];
  return {
    deadline: isISODate(r.deadline) ? r.deadline : null,
    allowedCountries: strList(r.allowedCountries),
    allowedStates: strList(r.allowedStates),
    educationLevels: levels.length > 0 ? Array.from(new Set(levels)) : null,
    fields: strList(r.fields),
    minGrade: grade(r.minGrade),
    otherRequirements: strList(r.otherRequirements, 8) ?? [],
  };
}

export function sanitizeMeta(raw: unknown): { title: string; organisation: string; type: OpportunityType } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 140) : fallback);
  const type = TYPES.includes(r.type as OpportunityType) ? (r.type as OpportunityType) : "other";
  return { title: s(r.title, "Pasted opportunity"), organisation: s(r.organisation, "Organisation not stated"), type };
}
