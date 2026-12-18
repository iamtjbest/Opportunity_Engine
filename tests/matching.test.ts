import { describe, expect, it } from "vitest";
import { assessMatch, rankMatches } from "@/lib/matching";
import { evaluate } from "@/lib/verdict";
import type { Opportunity, PublicUser } from "@/lib/types";

const TODAY = "2026-12-18";

const amina: PublicUser = {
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
  interests: ["Software internships"],
  skills: ["Python", "C"],
  experience: "Built Arduino prototypes",
  preferredTypes: ["internship", "scholarship"],
  notificationCadence: "daily",
};

const internOpp: Opportunity = {
  id: "intern-1",
  title: "Python Backend Internship",
  organisation: "Acme",
  type: "internship",
  location: "Remote (Nigeria)",
  source: "Sample",
  sourceUrl: "https://example.com/intern-1",
  summary: "Remote internship for Python developers.",
  rawText: "Remote internship for Python developers.",
  requirements: {
    deadline: "2027-02-01",
    allowedCountries: ["Nigeria"],
    allowedStates: null,
    educationLevels: ["undergraduate"],
    fields: ["Computer Engineering"],
    minGrade: null,
    otherRequirements: [],
  },
};

const genericOpp: Opportunity = {
  ...internOpp,
  id: "job-2",
  title: "General Support Role",
  type: "job",
  summary: "Part-time support role.",
  requirements: { ...internOpp.requirements, fields: ["Any"] },
};

describe("matching and ranking", () => {
  it("explains why an eligible opportunity matched using profile and skills", () => {
    const verdict = evaluate(internOpp.requirements, amina, TODAY);
    const match = assessMatch(internOpp, verdict, amina);
    expect(match.label).toBe("Strong match");
    expect(match.whyMatched).toContain("Computer Engineering");
    expect(match.whyMatched).toContain("Python");
    expect(match.matchedSignals.some((s) => s.includes("Python"))).toBe(true);
  });

  it("ranks stronger soft-signal matches higher within the eligible tier", () => {
    const v1 = evaluate(internOpp.requirements, amina, TODAY);
    const v2 = evaluate(genericOpp.requirements, amina, TODAY);
    const ranked = rankMatches([
      { id: "generic", verdict: v2, match: assessMatch(genericOpp, v2, amina) },
      { id: "intern", verdict: v1, match: assessMatch(internOpp, v1, amina) },
    ]);
    expect(ranked[0].id).toBe("intern");
  });
});
