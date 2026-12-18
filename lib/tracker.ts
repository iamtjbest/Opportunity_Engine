// Pure helpers for the My List tracker (status, requirement checklist, days left).

import { daysBetween, isISODate } from "./dates";
import type { ChecklistItem, SavedStatus } from "./types";

export const SAVED_STATUSES: SavedStatus[] = ["saved", "preparing", "applied"];

export const SAVED_STATUS_LABEL: Record<SavedStatus, string> = {
  saved: "Saved",
  preparing: "Preparing",
  applied: "Applied",
};

export function buildChecklist(otherRequirements: string[]): ChecklistItem[] {
  return otherRequirements
    .map((label) => label.trim())
    .filter(Boolean)
    .map((label) => ({ label, done: false }));
}

export function toggleChecklistItem(items: ChecklistItem[], index: number): ChecklistItem[] {
  return items.map((item, i) => (i === index ? { ...item, done: !item.done } : item));
}

export function daysLeftLabel(
  deadline: string | null,
  today: string,
): { text: string; urgent: boolean; closed: boolean } | null {
  if (!deadline || !isISODate(deadline)) return null;
  const left = daysBetween(today, deadline);
  if (left < 0) {
    const ago = -left;
    return { text: `Closed ${ago} day${ago === 1 ? "" : "s"} ago`, urgent: false, closed: true };
  }
  if (left === 0) return { text: "Closes today", urgent: true, closed: false };
  return { text: `${left} day${left === 1 ? "" : "s"} left`, urgent: left <= 30, closed: false };
}
