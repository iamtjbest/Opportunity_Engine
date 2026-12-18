// Shared opportunity collector used by both GET /api/ingest (Vercel Cron)
// and the dashboard's "Refresh opportunities" server action.

import { todayISO } from "./dates";
import { getExistingSourceUrls, getMeta, hasDatabaseUrl, insertOpportunity, setMeta } from "./db";
import { extractWithGemini, hasGeminiKey } from "./gemini";
import { sanitizeRequirements } from "./sanitize";
import { canFetchRemotive, fetchRemotiveCandidates, type SourceCandidate } from "./sources";
import type { Requirements } from "./types";

export const MAX_NEW_PER_RUN = 10;

export interface IngestSummary {
  fetched: number;
  added: number;
  skipped: number;
  failed: number;
  lastCollectedAt: string;
  remotiveSkippedCooldown: boolean;
  error?: string;
}

/** Deduplicates candidates against existingUrls (and within the batch) and caps at maxAdd. */
export function selectNewCandidates<T extends { sourceUrl: string }>(
  candidates: T[],
  existingUrls: Set<string>,
  maxAdd: number = MAX_NEW_PER_RUN,
): { selected: T[]; skipped: number } {
  const seen = new Set(existingUrls);
  const selected: T[] = [];
  let skipped = 0;

  for (const c of candidates) {
    const url = c.sourceUrl?.trim();
    if (!url || seen.has(url)) {
      skipped++;
      continue;
    }
    seen.add(url);
    if (selected.length < maxAdd) {
      selected.push(c);
    } else {
      skipped++;
    }
  }
  return { selected, skipped };
}

function mergeRequirements(structured: Requirements, extracted: Requirements): Requirements {
  return {
    deadline: extracted.deadline ?? structured.deadline,
    allowedCountries: extracted.allowedCountries ?? structured.allowedCountries,
    allowedStates: extracted.allowedStates ?? structured.allowedStates,
    educationLevels: extracted.educationLevels ?? structured.educationLevels,
    fields: extracted.fields ?? structured.fields,
    minGrade: extracted.minGrade ?? structured.minGrade,
    otherRequirements: extracted.otherRequirements.length > 0 ? extracted.otherRequirements : structured.otherRequirements,
  };
}

export async function runIngest(now: Date = new Date()): Promise<IngestSummary> {
  const nowISO = now.toISOString();
  if (!hasDatabaseUrl()) {
    return {
      fetched: 0,
      added: 0,
      skipped: 0,
      failed: 0,
      lastCollectedAt: nowISO,
      remotiveSkippedCooldown: false,
      error: "DATABASE_URL is not configured.",
    };
  }

  const lastRemotive = await getMeta("remotive_last_fetched_at");
  if (!canFetchRemotive(lastRemotive, now)) {
    const prevCollected = (await getMeta("last_collected_at")) ?? nowISO;
    return {
      fetched: 0,
      added: 0,
      skipped: 0,
      failed: 0,
      lastCollectedAt: prevCollected,
      remotiveSkippedCooldown: true,
    };
  }

  let candidates: SourceCandidate[] = [];
  try {
    candidates = await fetchRemotiveCandidates(25);
    await setMeta("remotive_last_fetched_at", nowISO);
  } catch (err) {
    console.error("[ingest] Remotive fetch failed:", err);
    return {
      fetched: 0,
      added: 0,
      skipped: 0,
      failed: 1,
      lastCollectedAt: (await getMeta("last_collected_at")) ?? nowISO,
      remotiveSkippedCooldown: false,
      error: err instanceof Error ? err.message : "Remotive fetch failed",
    };
  }

  const existingUrls = await getExistingSourceUrls();
  const { selected, skipped: preSkipped } = selectNewCandidates(candidates, existingUrls, MAX_NEW_PER_RUN);

  const today = todayISO(now);
  let added = 0;
  let skipped = preSkipped;
  let failed = 0;

  for (const item of selected) {
    let reqs = item.requirements;
    if (item.freeText && hasGeminiKey()) {
      try {
        const raw = await extractWithGemini(item.freeText, today);
        reqs = mergeRequirements(item.requirements, sanitizeRequirements(raw));
      } catch (err) {
        console.warn("[ingest] Gemini extraction failed for", item.sourceUrl, err);
        // Keep structured-only requirements (with nulls for unstated rules)
      }
    }

    try {
      const inserted = await insertOpportunity({
        id: item.id,
        title: item.title,
        organisation: item.organisation,
        type: item.type,
        location: item.location,
        source: item.source,
        sourceUrl: item.sourceUrl,
        snippet: item.snippet,
        requirements: reqs,
        origin: "collected",
      });
      if (inserted) added++;
      else skipped++;
    } catch (err) {
      console.error("[ingest] Insert failed for", item.sourceUrl, err);
      failed++;
    }
  }

  await setMeta("last_collected_at", nowISO);
  return {
    fetched: candidates.length,
    added,
    skipped,
    failed,
    lastCollectedAt: nowISO,
    remotiveSkippedCooldown: false,
  };
}
