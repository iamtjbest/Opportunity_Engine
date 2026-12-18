// Data access. JSON files are imported statically so they work locally and on Vercel.
import usersData from "@/data/users.json";
import opportunitiesData from "@/data/opportunities.json";
import { evaluate } from "./verdict";
import { templateExplanation, templateNextSteps } from "./explain";
import type { CheckResult, Opportunity, PublicUser, UserProfile } from "./types";

const users = usersData as UserProfile[];
const opportunities = opportunitiesData as Opportunity[];

export function getUsers(): UserProfile[] {
  return users;
}

export function toPublicUser(u: UserProfile): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...rest } = u;
  return rest;
}

export function findUserById(id: string | undefined): UserProfile | undefined {
  return users.find((u) => u.id === id);
}

export function findUserByLogin(email: string, password: string): UserProfile | undefined {
  const e = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === e && u.password === password);
}

export function getOpportunities(): Opportunity[] {
  return opportunities;
}

export function checkSavedOpportunity(opp: Opportunity, user: UserProfile, today: string): CheckResult {
  const verdict = evaluate(opp.requirements, user, today);
  return {
    opportunity: { id: opp.id, title: opp.title, organisation: opp.organisation, type: opp.type, sourceUrl: opp.sourceUrl },
    requirements: opp.requirements,
    verdict,
    explanation: templateExplanation(verdict, opp.title),
    nextSteps: templateNextSteps(verdict, opp.requirements, opp.title),
    source: "template",
  };
}
