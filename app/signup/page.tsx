import Link from "next/link";
import { redirect } from "next/navigation";
import { getUsers } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";
import PublicHeader from "@/components/PublicHeader";
import SignupForm from "./SignupForm";

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  const demoPresets = getUsers().map((u) => ({
    id: u.id,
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
          <h1 className="text-3xl font-extrabold tracking-tight">Create your Opzy profile</h1>
          <p className="mt-2 max-w-2xl text-base text-ink/80">
            Sign up to set your education, skills, and preferred opportunity types. Already have a demo account?{" "}
            <Link href="/login" className="font-semibold text-primary underline">
              Log in here
            </Link>
            .
          </p>
        </div>
        <SignupForm demoPresets={demoPresets} />
      </main>
    </div>
  );
}
