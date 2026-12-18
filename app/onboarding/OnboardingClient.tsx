"use client";

import { useRouter } from "next/navigation";
import ProfilePanel from "@/components/ProfilePanel";
import { useProfile } from "@/components/useProfile";
import type { PublicUser } from "@/lib/types";

export default function OnboardingClient({ user }: { user: PublicUser }) {
  const router = useRouter();
  const { profile, isCustomized, save, reset } = useProfile(user);

  return (
    <ProfilePanel
      profile={profile}
      isCustomized={isCustomized}
      onSave={save}
      onReset={reset}
      submitLabel="Save & see my matched feed"
      hideReset
      onAfterSave={() => router.push("/dashboard")}
    />
  );
}
