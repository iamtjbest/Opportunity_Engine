import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import PublicHeader from "@/components/PublicHeader";

const LOOP_STEPS = [
  { step: "1. Discover", desc: "Gather scattered scholarships, internships, fellowships, and remote jobs in one place." },
  { step: "2. Understand", desc: "Extract deadlines, country rules, education level, field, and grade — never inventing missing details." },
  { step: "3. Match", desc: "Deterministic rules check hard constraints first: Eligible, Missing info, or Not eligible." },
  { step: "4. Rank & Explain", desc: "Soft signals (skills, interests, experience, preferred type) rank matches with a plain-English reason." },
  { step: "5. Act & Track", desc: "Save listings, tick off document checklists, update status (Saved, Preparing, Applied), and give feedback." },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen">
      <PublicHeader isSignedIn={!!user} />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <section className="rounded-2xl bg-primary p-6 text-white sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
            Kwara AI Summit 2.0 · Track: Work
          </p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Never miss an opportunity that fits you
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            Opzy is a personalised opportunity discovery and tracking tool, not a job board. Relevance over volume.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={user ? "/dashboard" : "/signup"}
              className="rounded-xl bg-white px-5 py-3 text-base font-bold text-primary hover:bg-bg"
            >
              {user ? "Go to my feed" : "Get started — Sign up"}
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/40 px-5 py-3 text-base font-semibold text-white hover:bg-white/10"
            >
              Try demo accounts
            </Link>
          </div>
        </section>

        <section className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Eligibility Model</p>
            <h2 className="mt-1 text-xl font-bold">Hard rules first, never guessed</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              AI helps read messy WhatsApp or blog posts, but plain deterministic code decides hard eligibility:
              deadline, country/state, education level, field of study, and minimum grade. If a rule is missing, Opzy
              flags <strong>Missing info</strong> instead of guessing.
            </p>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Trust by Design</p>
            <h2 className="mt-1 text-xl font-bold">Every match explains itself</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              An unexplained match feels sketchy. Every card shows a match score, the exact soft signals (skills,
              interests, experience, preferred type), a plain-language reason, and a rule-by-rule breakdown.
            </p>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">The Opzy loop</h2>
          <p className="mt-1 text-sm text-ink/70">Discover → Understand → Match → Rank → Explain → Act → Track → Learn</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LOOP_STEPS.map((item) => (
              <div key={item.step} className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-bold text-primary">{item.step}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-6 text-sm text-ink/60">
          <p>Opzy prototype · Fictional personas and sample data for demo purposes.</p>
          <div className="flex gap-4 font-semibold text-primary">
            <Link href="/about" className="hover:underline">About</Link>
            <Link href="/faq" className="hover:underline">FAQ</Link>
            <Link href="/login" className="hover:underline">Log in</Link>
            <Link href="/signup" className="hover:underline">Sign up</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
