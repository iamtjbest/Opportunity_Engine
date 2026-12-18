import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import PublicHeader from "@/components/PublicHeader";

export default async function AboutPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen">
      <PublicHeader isSignedIn={!!user} />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight">About Opzy</h1>
        <p className="mt-3 text-lg text-ink/80">
          Opzy is a personalised opportunity discovery and tracking tool, not a job board. Relevance over volume.
        </p>

        <section className="mt-8 space-y-6 rounded-2xl border border-black/10 bg-white p-6">
          <div>
            <h2 className="text-xl font-bold">The problem we solve</h2>
            <p className="mt-2 leading-relaxed text-ink/80">
              Nigerian students and graduates miss scholarships, fellowships, internships, and jobs because listings
              are scattered across WhatsApp groups, X, LinkedIn, and blogs. Eligibility rules are buried in long
              paragraphs, so applicants waste hours on things they do not qualify for and miss deadlines on things they do.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">How our Matching &amp; Ranking model works</h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-ink/80">
              <li>
                <strong>Hard constraints (deterministic):</strong> country/state, education level, field, grade, and
                deadline are checked in plain code. Failing one blocks eligibility.
              </li>
              <li>
                <strong>Relevance (soft signals):</strong> skills, interests, and experience help rank eligible
                opportunities without hiding valid options.
              </li>
              <li>
                <strong>Preference:</strong> your chosen opportunity types (e.g. internships, scholarships) and location
                preferences refine the feed.
              </li>
              <li>
                <strong>Visible explanation:</strong> every recommendation explains why it matched in plain English.
              </li>
            </ol>
          </div>
        </section>

        <div className="mt-8 flex gap-3">
          <Link href="/signup" className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
            Create your profile
          </Link>
          <Link href="/faq" className="rounded-xl border border-black/20 px-5 py-2.5 font-semibold hover:bg-black/5">
            Read the FAQ
          </Link>
        </div>
      </main>
    </div>
  );
}
