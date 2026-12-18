"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findUserByLogin, loadOpportunities } from "@/lib/data";
import { runIngest, type IngestSummary } from "@/lib/ingest";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/session";
import type { Opportunity } from "@/lib/types";

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = findUserByLogin(email, password);
  if (!user) return { error: "Email or password is wrong. Use one of the demo accounts." };

  const store = await cookies();
  store.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/dashboard");
}

export async function signup(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const presetId = String(formData.get("presetId") ?? "").trim();

  if (!email || !password) {
    return { error: "Enter an email and password, or pick a demo signup preset." };
  }

  // Mock signup maps onto a demo session id (defaulting to amina or chosen preset) and opens Onboarding.
  const matched = findUserByLogin(email, password);
  const userId = matched?.id ?? (presetId || "amina");

  const store = await cookies();
  store.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/onboarding");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function refreshOpportunities(): Promise<{
  summary: IngestSummary;
  opportunities: Opportunity[];
  offline: boolean;
}> {
  if (!(await getCurrentUser())) {
    throw new Error("Please log in first.");
  }
  const summary = await runIngest();
  const { opportunities, offline } = await loadOpportunities();
  return { summary, opportunities, offline };
}
