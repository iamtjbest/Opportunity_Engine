import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import PublicHeader from "@/components/PublicHeader";

const FAQS = [
  {
    q: "How does Opzy decide if I am Eligible?",
    a: "Hard constraints (deadline, country/state, education level, field of study, minimum grade) are evaluated by deterministic TypeScript rules, not by AI guessing. If any rule fails, the verdict is Not eligible.",
  },
  {
    q: "What does Missing info mean?",
    a: "It means the listing did not state an important rule (such as deadline, country, or education level). Opzy never invents missing requirements — it flags them so you can verify before applying.",
  },
  {
    q: "Why does Opzy show a 'Why this matched' sentence on every card?",
    a: "Because a match without an explanation is hard to trust. You can always see which hard rules passed and which soft signals (skills, interests, experience, preferred type) contributed to the ranking.",
  },
  {
    q: "Where do opportunities come from?",
    a: "From our seeded sample set, verified remote listings via Remotive (collected on a 6-hour cooldown), and any listing you paste into 'Check an opportunity'.",
  },
  {
    q: "Is my data stored on a server?",
    a: "This hackathon prototype uses mock accounts (no real authentication). Your profile edits, saved list, checklists, notification cadence, and feedback are stored in your browser's localStorage.",
  },
];

export default async function FaqPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen">
      <PublicHeader isSignedIn={!!user} />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight">Frequently asked questions</h1>
        <p className="mt-2 text-ink/70">How Opzy checks eligibility, ranks matches, and handles your data.</p>

        <div className="mt-8 space-y-4">
          {FAQS.map((item) => (
            <section key={item.q} className="rounded-2xl border border-black/10 bg-white p-6">
              <h2 className="text-lg font-bold">{item.q}</h2>
              <p className="mt-2 leading-relaxed text-ink/80">{item.a}</p>
            </section>
          ))}
        </div>

        <div className="mt-8 flex gap-3">
          <Link href="/signup" className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
            Get started
          </Link>
          <Link href="/login" className="rounded-xl border border-black/20 px-5 py-2.5 font-semibold hover:bg-black/5">
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
