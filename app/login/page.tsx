import Link from "next/link";
import { redirect } from "next/navigation";
import { getUsers } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";
import PublicHeader from "@/components/PublicHeader";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  // Demo accounts are intentionally shown openly. Mock data only.
  const demoAccounts = getUsers().map((u) => ({
    name: u.name || u.id,
    email: u.email,
    password: u.password,
    blurb:
      u.educationLevel === "undergraduate"
        ? `${u.yearOfStudy}00L ${u.fieldOfStudy}, ${u.city}`
        : `Graduate, ${u.fieldOfStudy}, ${u.city}`,
  }));

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto flex max-w-5xl flex-col justify-center px-4 py-10">
        <div className="mb-8">
          <p className="text-4xl font-extrabold tracking-tight text-primary">Opzy</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">Never miss an opportunity that fits you</p>
          <p className="mt-2 max-w-2xl text-base text-ink/80">
            Opzy is a personalised opportunity discovery and tracking tool, not a job board. Relevance over volume.
          </p>
        </div>
        <LoginForm demoAccounts={demoAccounts} />
        <p className="mt-6 text-sm text-ink/70">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-primary underline">
            Sign up and set up your profile
          </Link>
        </p>
        <p className="mt-4 text-sm text-ink/60">Prototype for the Kwara AI Summit 2.0 Hackathon. All people and listings are fictional test data.</p>
      </main>
    </div>
  );
}
