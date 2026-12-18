"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { mergeProfile, validateProfileEdits } from "@/lib/profile";
import type { ProfileEdits, PublicUser } from "@/lib/types";

export function useProfile(demoUser: PublicUser) {
  const key = `opzy:profile:${demoUser.id}`;
  const [edits, setEdits] = useState<ProfileEdits | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        setEdits(null);
        return;
      }
      const res = validateProfileEdits(JSON.parse(raw));
      setEdits(res.ok ? res.edits : null);
    } catch {
      setEdits(null);
    }
  }, [key]);

  const profile = useMemo(() => (edits ? mergeProfile(demoUser, edits) : demoUser), [demoUser, edits]);

  const save = useCallback(
    (candidate: unknown): { ok: true } | { ok: false; error: string } => {
      const res = validateProfileEdits(candidate);
      if (!res.ok) return res;
      setEdits(res.edits);
      try {
        window.localStorage.setItem(key, JSON.stringify(res.edits));
      } catch {
        // storage full or blocked: keep in memory
      }
      return { ok: true };
    },
    [key],
  );

  const reset = useCallback(() => {
    setEdits(null);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }, [key]);

  return { profile, isCustomized: edits !== null, save, reset };
}
