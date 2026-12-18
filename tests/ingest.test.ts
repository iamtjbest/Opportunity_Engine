import { describe, expect, it } from "vitest";
import { selectNewCandidates } from "@/lib/ingest";
import { canFetchRemotive, mapRemotiveJob } from "@/lib/sources";
import { truncateSnippet, MAX_SNIPPET_LENGTH } from "@/lib/db";
import { sanitizeMeta, sanitizeRequirements } from "@/lib/sanitize";

describe("collector deduplication and cap", () => {
  it("skips existing sourceUrls, duplicates in batch, and caps at 10", () => {
    const existing = new Set(["https://example.com/1", "https://example.com/2"]);
    const candidates = [
      { sourceUrl: "https://example.com/1", title: "Already in DB" },
      { sourceUrl: "https://example.com/3", title: "New 3" },
      { sourceUrl: "https://example.com/3", title: "Duplicate in batch" },
      ...Array.from({ length: 12 }, (_, i) => ({
        sourceUrl: `https://example.com/new-${i}`,
        title: `New ${i}`,
      })),
    ];

    const { selected, skipped } = selectNewCandidates(candidates, existing, 10);
    expect(selected).toHaveLength(10);
    expect(selected[0].sourceUrl).toBe("https://example.com/3");
    expect(skipped).toBe(5); // 1 existing + 1 batch dup + 3 over the 10-item cap
  });
});

describe("Remotive source and snippet limits", () => {
  it("enforces the 6-hour cooldown", () => {
    const now = new Date("2026-12-18T12:00:00Z");
    expect(canFetchRemotive(null, now)).toBe(true);
    expect(canFetchRemotive("2026-12-18T08:00:00Z", now)).toBe(false); // 4h ago
    expect(canFetchRemotive("2026-12-18T06:00:00Z", now)).toBe(true); // 6h ago
  });

  it("truncates snippets to 500 characters", () => {
    const long = "word ".repeat(200);
    const out = truncateSnippet(long);
    expect(out.length).toBeLessThanOrEqual(MAX_SNIPPET_LENGTH);
    expect(out.endsWith("…")).toBe(true);
  });

  it("maps Remotive job fields and leaves unstated rules null", () => {
    const mapped = mapRemotiveJob({
      id: 42,
      url: "https://remotive.com/remote-jobs/software-dev/test-42",
      title: "Backend Intern",
      company_name: "Acme",
      job_type: "internship",
      candidate_required_location: "Worldwide",
      description: "<p>Build APIs with Node.js.</p>",
    });
    expect(mapped).not.toBeNull();
    expect(mapped?.type).toBe("internship");
    expect(mapped?.requirements.allowedCountries).toEqual(["Any"]);
    expect(mapped?.requirements.deadline).toBeNull();
    expect(mapped?.requirements.educationLevels).toBeNull();
  });
});

describe("extraction sanitiser", () => {
  it("turns malformed fields into null and filters invalid values", () => {
    const reqs = sanitizeRequirements({
      deadline: "next Friday",
      allowedCountries: ["Nigeria", "", 123],
      allowedStates: [],
      educationLevels: ["undergraduate", "bogus"],
      fields: ["Computer Science"],
      minGrade: { cgpa: 4.5, scale: 4.0, classification: "2:1" },
      otherRequirements: Array.from({ length: 12 }, (_, i) => `Req ${i}`),
    });

    expect(reqs.deadline).toBeNull();
    expect(reqs.allowedCountries).toEqual(["Nigeria"]);
    expect(reqs.allowedStates).toBeNull();
    expect(reqs.educationLevels).toEqual(["undergraduate"]);
    expect(reqs.minGrade).toEqual({ cgpa: 4.5, scale: null, classification: "2:1" });
    expect(reqs.otherRequirements).toHaveLength(8);
  });

  it("sanitises metadata with safe fallbacks", () => {
    expect(sanitizeMeta({ title: "", organisation: null, type: "unknown" })).toEqual({
      title: "Pasted opportunity",
      organisation: "Organisation not stated",
      type: "other",
    });
  });
});
