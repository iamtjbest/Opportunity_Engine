// Server-only Postgres client using Neon (@neondatabase/serverless).
// Reads DATABASE_URL from process.env; never hardcode credentials.

import { neon } from "@neondatabase/serverless";
import type { Opportunity, OpportunityOrigin, OpportunityType, Requirements } from "./types";

export const MAX_SNIPPET_LENGTH = 500;

export function truncateSnippet(text: string, max = MAX_SNIPPET_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

export function hasDatabaseUrl(): boolean {
  return !!process.env.DATABASE_URL?.trim();
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

let schemaReady: Promise<void> | null = null;

export async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS opportunities (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          organisation TEXT NOT NULL,
          type TEXT NOT NULL,
          location TEXT NOT NULL DEFAULT 'Not stated',
          source TEXT NOT NULL DEFAULT 'Seed',
          source_url TEXT UNIQUE,
          snippet TEXT NOT NULL DEFAULT '' CHECK (char_length(snippet) <= 500),
          requirements JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          origin TEXT NOT NULL CHECK (origin IN ('seed', 'collected'))
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS ingest_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

type DbRow = {
  id: string;
  title: string;
  organisation: string;
  type: string;
  location: string;
  source: string;
  source_url: string | null;
  snippet: string;
  requirements: Requirements;
  origin: OpportunityOrigin;
};

export async function listDbOpportunities(): Promise<Opportunity[]> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, title, organisation, type, location, source, source_url, snippet, requirements, origin
    FROM opportunities
    ORDER BY created_at DESC, id ASC
  `) as DbRow[];

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    organisation: r.organisation,
    type: r.type as OpportunityType,
    location: r.location,
    source: r.source,
    sourceUrl: r.source_url,
    summary: r.snippet,
    rawText: r.snippet,
    requirements: r.requirements,
    origin: r.origin,
  }));
}

export async function getExistingSourceUrls(): Promise<Set<string>> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT source_url FROM opportunities WHERE source_url IS NOT NULL
  `) as { source_url: string }[];
  return new Set(rows.map((r) => r.source_url));
}

export type NewOpportunityRow = {
  id: string;
  title: string;
  organisation: string;
  type: OpportunityType;
  location: string;
  source: string;
  sourceUrl: string;
  snippet: string;
  requirements: Requirements;
  origin: OpportunityOrigin;
};

export async function insertOpportunity(row: NewOpportunityRow): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const snippet = truncateSnippet(row.snippet);
  const inserted = (await sql`
    INSERT INTO opportunities (id, title, organisation, type, location, source, source_url, snippet, requirements, origin)
    VALUES (
      ${row.id},
      ${row.title},
      ${row.organisation},
      ${row.type},
      ${row.location},
      ${row.source},
      ${row.sourceUrl},
      ${snippet},
      ${JSON.stringify(row.requirements)}::jsonb,
      ${row.origin}
    )
    ON CONFLICT (source_url) DO NOTHING
    RETURNING id
  `) as { id: string }[];
  return inserted.length > 0;
}

export async function getMeta(key: string): Promise<string | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`SELECT value FROM ingest_meta WHERE key = ${key}`) as { value: string }[];
  return rows[0]?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO ingest_meta (key, value, updated_at)
    VALUES (${key}, ${value}, NOW())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
  `;
}
