import { describe, expect, it } from "vitest";
import { computeStats } from "@/lib/verdict";
import { mergeProfile, validateProfileEdits } from "@/lib/profile";
import { buildChecklist, daysLeftLabel, toggleChecklistItem } from "@/lib/tracker";
import type { PublicUser } from "@/lib/types";

const TODAY = "2026-12-18";

const baseUser: PublicUser = {
  id: "amina",
  name: "Amina Yusuf",
  email: "amina@demo.opzy",
  country: "Nigeria",
  state: "Kaduna",
  city: "Zaria",
  educationLevel: "undergraduate",
  yearOfStudy: 3,
  fieldOfStudy: "Computer Engineering",
  cgpa: 4.21,
  cgpaScale: 5.0,
  gradeClass: "Second Class Upper",
  graduationYear: 2028,
  interests: [],
  skills: [],
};

describe("computeStats", () => {
  it("counts eligible, missingInfo, and open deadlines within 30 days", () => {
    const stats = computeStats(
      [
        { verdict: { status: "eligible" }, requirements: { deadline: "2027-01-10" } }, // 23 days -> closingSoon
        { verdict: { status: "eligible" }, requirements: { deadline: "2027-02-15" } }, // 59 days -> not closingSoon
        { verdict: { status: "missing_info" }, requirements: { deadline: null } },
        { verdict: { status: "not_eligible" }, requirements: { deadline: "2026-11-30" } }, // passed -> not closingSoon
        { verdict: { status: "not_eligible" }, requirements: { deadline: "2026-12-18" } }, // today -> closingSoon
      ],
      TODAY,
    );
    expect(stats).toEqual({ eligible: 2, missingInfo: 1, closingSoon: 2 });
  });
});

describe("profile validation and merging", () => {
  it("accepts valid edits", () => {
    const res = validateProfileEdits({
      educationLevel: "graduate",
      fieldOfStudy: "  Data Science ",
      cgpa: 3.75,
      cgpaScale: 4.0,
      state: "Kwara",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.edits.fieldOfStudy).toBe("Data Science");
      expect(res.edits.cgpa).toBe(3.75);
    }
  });

  it("rejects CGPA above its scale or negative", () => {
    expect(
      validateProfileEdits({
        educationLevel: "undergraduate",
        fieldOfStudy: "Law",
        cgpa: 4.5,
        cgpaScale: 4.0,
        state: "Lagos",
      }).ok,
    ).toBe(false);
    expect(
      validateProfileEdits({
        educationLevel: "undergraduate",
        fieldOfStudy: "Law",
        cgpa: -1,
        cgpaScale: 5.0,
        state: "Lagos",
      }).ok,
    ).toBe(false);
  });

  it("rejects invalid education level", () => {
    expect(
      validateProfileEdits({
        educationLevel: "phd",
        fieldOfStudy: "Law",
        cgpa: 4.0,
        cgpaScale: 5.0,
        state: "Lagos",
      }).ok,
    ).toBe(false);
  });

  it("clears stale gradeClass when CGPA changes and keeps base on invalid edits", () => {
    const updated = mergeProfile(baseUser, {
      educationLevel: "graduate",
      fieldOfStudy: "Economics",
      cgpa: 4.6,
      cgpaScale: 5.0,
      state: "Kwara",
    });
    expect(updated.educationLevel).toBe("graduate");
    expect(updated.gradeClass).toBeNull();

    const unchanged = mergeProfile(baseUser, { educationLevel: "bad" });
    expect(unchanged).toEqual(baseUser);
  });
});

describe("tracker helpers", () => {
  it("builds and toggles checklist items", () => {
    const items = buildChecklist(["CV", "Transcript"]);
    expect(items).toEqual([
      { label: "CV", done: false },
      { label: "Transcript", done: false },
    ]);
    const next = toggleChecklistItem(items, 1);
    expect(next[0].done).toBe(false);
    expect(next[1].done).toBe(true);
  });

  it("formats days left and flags urgent or closed", () => {
    expect(daysLeftLabel("2026-12-18", TODAY)).toEqual({ text: "Closes today", urgent: true, closed: false });
    expect(daysLeftLabel("2027-01-10", TODAY)).toEqual({ text: "23 days left", urgent: true, closed: false });
    expect(daysLeftLabel("2027-02-15", TODAY)).toEqual({ text: "59 days left", urgent: false, closed: false });
    expect(daysLeftLabel("2026-11-30", TODAY)).toEqual({ text: "Closed 18 days ago", urgent: false, closed: true });
    expect(daysLeftLabel(null, TODAY)).toBeNull();
  });
});
