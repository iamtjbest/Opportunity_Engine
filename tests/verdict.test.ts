import { describe, expect, it } from "vitest";
import users from "@/data/users.json";
import opportunities from "@/data/opportunities.json";
import { evaluate, checkGrade, fieldMatches, countryMatches } from "@/lib/verdict";
import type { Opportunity, Requirements, UserProfile } from "@/lib/types";

const TODAY = "2026-12-18";
const amina = (users as UserProfile[]).find((u) => u.id.startsWith("amina"))!;
const chidi = (users as UserProfile[]).find((u) => u.id.startsWith("chidi"))!;
const opp = (id: string) => (opportunities as Opportunity[]).find((o) => o.id === id)!.requirements;

const base: Requirements = {
  deadline: "2027-02-01",
  allowedCountries: ["Nigeria"],
  allowedStates: null,
  educationLevels: ["undergraduate"],
  fields: ["Engineering"],
  minGrade: { cgpa: 3.5, scale: 5.0, classification: null },
  otherRequirements: [],
};

describe("verdict: one case per verdict", () => {
  it("Eligible: Amina meets every rule", () => {
    const v = evaluate(base, amina, TODAY);
    expect(v.status).toBe("eligible");
    expect(v.rules.every((r) => r.status === "pass")).toBe(true);
  });

  it("Not eligible: Chidi is a graduate in Economics, not an engineering undergraduate", () => {
    const v = evaluate(base, chidi, TODAY);
    expect(v.status).toBe("not_eligible");
    expect(v.rules.find((r) => r.key === "educationLevel")?.status).toBe("fail");
    expect(v.rules.find((r) => r.key === "field")?.status).toBe("fail");
  });

  it("Missing info: no deadline or country stated", () => {
    const v = evaluate({ ...base, deadline: null, allowedCountries: null }, amina, TODAY);
    expect(v.status).toBe("missing_info");
    expect(v.rules.find((r) => r.key === "deadline")?.status).toBe("missing");
    expect(v.rules.find((r) => r.key === "country")?.status).toBe("missing");
  });
});

describe("verdict: edge cases", () => {
  it("a passed deadline makes it Not eligible even if everything else passes", () => {
    const v = evaluate({ ...base, deadline: "2026-11-30" }, amina, TODAY);
    expect(v.status).toBe("not_eligible");
    expect(v.rules[0].reason).toContain("18 days ago");
  });

  it("a fail beats missing info", () => {
    const v = evaluate({ ...base, deadline: null, educationLevels: ["postgraduate"] }, amina, TODAY);
    expect(v.status).toBe("not_eligible");
  });

  it("unstated field and grade do not block", () => {
    const v = evaluate({ ...base, fields: null, minGrade: null }, amina, TODAY);
    expect(v.status).toBe("eligible");
  });

  it("converts between 4.0 and 5.0 scales", () => {
    expect(checkGrade({ cgpa: 3.0, scale: 4.0, classification: null }, amina).status).toBe("pass"); // 4.21/5 = .84 >= .75
    expect(checkGrade({ cgpa: 3.5, scale: 4.0, classification: null }, chidi).status).toBe("fail"); // 3.92/5 = .78 < .875
  });

  it("compares degree classes", () => {
    expect(checkGrade({ cgpa: null, scale: null, classification: "2:1" }, chidi).status).toBe("pass");
    expect(checkGrade({ cgpa: null, scale: null, classification: "First Class" }, chidi).status).toBe("fail");
  });

  it("matches fields and regions", () => {
    expect(fieldMatches("Engineering", "Computer Engineering")).toBe(true);
    expect(fieldMatches("Social Sciences", "Economics")).toBe(true);
    expect(fieldMatches("Engineering", "Economics")).toBe(false);
    expect(countryMatches("West Africa", "Nigeria")).toBe(true);
    expect(countryMatches("Kenya", "Nigeria")).toBe(false);
  });
});

describe("sample data gives the expected demo verdicts", () => {
  const cases: [string, string, string][] = [
    ["kwara-youth-tech-fellowship-2027", "not_eligible", "eligible"],
    ["women-in-engineering-scholarship-2027", "eligible", "not_eligible"],
    ["fintech-graduate-analyst-2027", "not_eligible", "eligible"],
    ["pan-african-software-internship-2027", "eligible", "not_eligible"],
    ["harmattan-data-bootcamp-scholarship-2026", "not_eligible", "not_eligible"],
    ["community-impact-fellowship", "missing_info", "missing_info"],
    ["global-masters-scholarship-2027", "not_eligible", "not_eligible"],
    ["remote-customer-success-associate-2027", "eligible", "eligible"],
  ];
  it.each(cases)("%s -> Amina %s, Chidi %s", (id, forAmina, forChidi) => {
    expect(evaluate(opp(id), amina, TODAY).status).toBe(forAmina);
    expect(evaluate(opp(id), chidi, TODAY).status).toBe(forChidi);
  });
});
