import Link from "next/link";
import { redirect } from "next/navigation";
import { toPublicUser } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";
import OnboardingClient from "./OnboardingClient";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signup");

  return (
    <div className="min-h-screen">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-primary">
            Opzy
          </Link>
          <Link href="/dashboard" className="text-sm font-semibold text-primary underline">
            Skip to feed →
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Step 2 of 2 · Onboarding</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Tell Opzy what fits you</h1>
        <p className="mt-2 mb-6 text-ink/75">
          Set your education, skills, preferred opportunity types, and match cadence. You can change these anytime.
        </p>
        <OnboardingClient user={toPublicUser(user)} />
      </main>
    </div>
  );
}
