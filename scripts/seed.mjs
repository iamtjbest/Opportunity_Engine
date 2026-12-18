// Seed script: loads data/opportunities.json into Neon Postgres with origin = "seed".
// Usage: npm run seed

import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

function truncateSnippet(text, max = 500) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

async function main() {
  loadEnvLocal();
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) {
    console.error("Error: DATABASE_URL is not set in environment or .env.local.");
    process.exit(1);
  }

  const sql = neon(dbUrl);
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

  const filePath = path.resolve(process.cwd(), "data/opportunities.json");
  const list = JSON.parse(fs.readFileSync(filePath, "utf8"));

  let upserted = 0;
  for (const opp of list) {
    const snippet = truncateSnippet(opp.summary || opp.rawText || "");
    await sql`
      INSERT INTO opportunities (id, title, organisation, type, location, source, source_url, snippet, requirements, origin)
      VALUES (
        ${opp.id},
        ${opp.title},
        ${opp.organisation},
        ${opp.type},
        ${opp.location || "Not stated"},
        ${opp.source || "Seed"},
        ${opp.sourceUrl || null},
        ${snippet},
        ${JSON.stringify(opp.requirements)}::jsonb,
        'seed'
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        organisation = EXCLUDED.organisation,
        type = EXCLUDED.type,
        location = EXCLUDED.location,
        source = EXCLUDED.source,
        source_url = EXCLUDED.source_url,
        snippet = EXCLUDED.snippet,
        requirements = EXCLUDED.requirements
    `;
    upserted++;
  }

  console.log(`Seeded ${upserted} opportunities into Postgres.`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
