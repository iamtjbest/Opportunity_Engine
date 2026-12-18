// External opportunity sources for Opzy's collector.
// Currently only Remotive (public remote jobs API).
// Terms: attribute "via Remotive" with link back, never resubmit Remotive jobs elsewhere,
// use a clear User-Agent, and fetch at most once every 6 hours (<= 4/day).

import { truncateSnippet } from "./db";
import type { OpportunityType, Requirements } from "./types";

export const OPZY_USER_AGENT = "Opzy-Opportunity-Engine/1.0 (Kwara AI Summit prototype)";
export const REMOTIVE_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours (max 4 fetches/day)

export function canFetchRemotive(lastFetchedISO: string | null, now: Date = new Date()): boolean {
  if (!lastFetchedISO) return true;
  const last = Date.parse(lastFetchedISO);
  if (Number.isNaN(last)) return true;
  return now.getTime() - last >= REMOTIVE_COOLDOWN_MS;
}

export interface SourceCandidate {
  id: string;
  title: string;
  organisation: string;
  type: OpportunityType;
  location: string;
  source: "Remotive";
  sourceUrl: string;
  snippet: string;
  requirements: Requirements;
  /** In-memory only for optional Gemini extraction; never persisted to Postgres. */
  freeText?: string;
}

type RemotiveJob = {
  id?: number;
  url?: string;
  title?: string;
  company_name?: string;
  category?: string;
  job_type?: string;
  candidate_required_location?: string;
  description?: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function mapAllowedCountries(loc: string | undefined): string[] | null {
  const clean = (loc ?? "").trim();
  if (!clean) return null;
  if (/^(anywhere|worldwide|global|remote)$/i.test(clean)) return ["Any"];
  return clean
    .split(/[,/]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export function mapRemotiveJob(job: RemotiveJob): SourceCandidate | null {
  const url = typeof job.url === "string" ? job.url.trim() : "";
  const title = typeof job.title === "string" ? job.title.trim() : "";
  if (!url || !/^https?:\/\//i.test(url) || !title) return null;

  const organisation = typeof job.company_name === "string" && job.company_name.trim()
    ? job.company_name.trim()
    : "Organisation not stated";
  const location = typeof job.candidate_required_location === "string" && job.candidate_required_location.trim()
    ? job.candidate_required_location.trim()
    : "Remote";
  const type: OpportunityType = /intern/i.test(job.job_type ?? "") ? "internship" : "job";

  const plain = typeof job.description === "string" ? stripHtml(job.description) : "";
  const snippet = truncateSnippet(plain || `${title} at ${organisation} (${location}).`);

  return {
    id: `remotive-${job.id ?? Date.now().toString(36)}`,
    title: title.slice(0, 140),
    organisation: organisation.slice(0, 140),
    type,
    location: location.slice(0, 100),
    source: "Remotive",
    sourceUrl: url,
    snippet,
    requirements: {
      deadline: null,
      allowedCountries: mapAllowedCountries(job.candidate_required_location),
      allowedStates: null,
      educationLevels: null,
      fields: null,
      minGrade: null,
      otherRequirements: [],
    },
    freeText: plain ? plain.slice(0, 4000) : undefined,
  };
}

export async function fetchRemotiveCandidates(limit = 25): Promise<SourceCandidate[]> {
  const res = await fetch(`https://remotive.com/api/remote-jobs?limit=${limit}`, {
    headers: { "User-Agent": OPZY_USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Remotive API ${res.status}`);
  }
  const data = (await res.json()) as { jobs?: RemotiveJob[] };
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];
  return jobs.map(mapRemotiveJob).filter((x): x is SourceCandidate => x !== null);
}
