import { cookies } from "next/headers";
import { findUserById } from "./data";
import type { UserProfile } from "./types";

// Mock session: the cookie just holds the demo user's id. Not real authentication.
export const SESSION_COOKIE = "opzy_user";

export async function getCurrentUser(): Promise<UserProfile | undefined> {
  const store = await cookies();
  return findUserById(store.get(SESSION_COOKIE)?.value);
}
