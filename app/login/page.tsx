import { redirect } from "next/navigation";
import { getUsers } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  // Demo accounts are intentionally shown openly. Mock data only.
  const demoAccounts = getUsers().map((u) => ({
    name: u.name,
    email: u.email,
    password: u.password,
    blurb:
      u.educationLevel === "undergraduate"
        ? `${u.yearOfStudy}00L ${u.fieldOfStudy}, ${u.city}`
        : `Graduate, ${u.fieldOfStudy}, ${u.city}`,
  }));

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-10">
      <div className="mb-8">
        <p className="text-4xl font-extrabold tracking-tight text-primary">Opzy</p>
        <p className="mt-2 max-w-xl text-lg text-ink/80">
          Paste any scholarship, internship, fellowship or job. Opzy tells you if you qualify, why, and what to do next.
        </p>
      </div>
      <LoginForm demoAccounts={demoAccounts} />
      <p className="mt-8 text-sm text-ink/60">Prototype for the Kwara AI Summit 2.0 Hackathon. All people and listings are fictional test data.</p>
    </main>
  );
}
