// Profile edit validation and merging, shared by the Profile UI and /api/check.

import { EDUCATION_LEVELS, type EducationLevel, type ProfileEdits, type PublicUser, type UserProfile } from "./types";

export function validateProfileEdits(
  raw: unknown,
): { ok: true; edits: ProfileEdits } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid profile data." };
  const r = raw as Record<string, unknown>;

  if (!EDUCATION_LEVELS.includes(r.educationLevel as EducationLevel)) {
    return { ok: false, error: "Choose a valid education level." };
  }
  const fieldOfStudy = typeof r.fieldOfStudy === "string" ? r.fieldOfStudy.trim().slice(0, 80) : "";
  if (!fieldOfStudy) return { ok: false, error: "Field of study is required." };

  const state = typeof r.state === "string" ? r.state.trim().slice(0, 60) : "";
  if (!state) return { ok: false, error: "State is required." };

  const cgpaScale = typeof r.cgpaScale === "string" ? Number(r.cgpaScale) : r.cgpaScale;
  if (typeof cgpaScale !== "number" || !Number.isFinite(cgpaScale) || cgpaScale < 1 || cgpaScale > 10) {
    return { ok: false, error: "CGPA scale must be between 1.0 and 10.0." };
  }

  const cgpa = typeof r.cgpa === "string" ? Number(r.cgpa) : r.cgpa;
  if (typeof cgpa !== "number" || !Number.isFinite(cgpa) || cgpa < 0 || cgpa > cgpaScale) {
    return { ok: false, error: `CGPA must be between 0 and ${cgpaScale.toFixed(1)}.` };
  }

  return {
    ok: true,
    edits: {
      educationLevel: r.educationLevel as EducationLevel,
      fieldOfStudy,
      cgpa: Math.round(cgpa * 100) / 100,
      cgpaScale: Math.round(cgpaScale * 100) / 100,
      state,
    },
  };
}

/** Merges validated edits onto a user profile; returns base unchanged if invalid. */
export function mergeProfile<T extends PublicUser | UserProfile>(base: T, raw: unknown): T {
  const res = validateProfileEdits(raw);
  if (!res.ok) return base;
  const { edits } = res;
  const gradeChanged = edits.cgpa !== base.cgpa || edits.cgpaScale !== base.cgpaScale;
  return {
    ...base,
    ...edits,
    gradeClass: gradeChanged ? null : base.gradeClass,
  };
}
