"use client";

import { useCallback, useEffect, useState } from "react";
import { buildChecklist, toggleChecklistItem } from "@/lib/tracker";
import type { CheckResult, ChecklistItem, SavedStatus } from "@/lib/types";

export type SavedItem = CheckResult & {
  savedAt: string;
  status: SavedStatus;
  checklist: ChecklistItem[];
};

function normalizeSaved(raw: unknown): SavedItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is CheckResult & Partial<SavedItem> => !!x && typeof x === "object" && "opportunity" in x)
    .map((item) => ({
      ...item,
      savedAt: typeof item.savedAt === "string" ? item.savedAt : new Date().toISOString(),
      status: item.status === "preparing" || item.status === "applied" ? item.status : "saved",
      checklist: Array.isArray(item.checklist)
        ? item.checklist
        : buildChecklist(item.requirements?.otherRequirements ?? []),
    }));
}

// Saved list lives in the browser (localStorage), one list per demo user.
export function useSavedList(userId: string) {
  const key = `opzy:list:${userId}`;
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      setItems(raw ? normalizeSaved(JSON.parse(raw)) : []);
    } catch {
      setItems([]);
    }
    setLoaded(true);
  }, [key]);

  const persist = useCallback(
    (next: SavedItem[]) => {
      setItems(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // storage full or blocked: keep in memory only
      }
    },
    [key],
  );

  const isSaved = useCallback((id: string) => items.some((i) => i.opportunity.id === id), [items]);

  const add = useCallback(
    (result: CheckResult) => {
      if (items.some((i) => i.opportunity.id === result.opportunity.id)) return;
      const entry: SavedItem = {
        ...result,
        savedAt: new Date().toISOString(),
        status: "saved",
        checklist: buildChecklist(result.requirements.otherRequirements ?? []),
      };
      persist([entry, ...items]);
    },
    [items, persist],
  );

  const remove = useCallback((id: string) => persist(items.filter((i) => i.opportunity.id !== id)), [items, persist]);

  const setStatus = useCallback(
    (id: string, status: SavedStatus) => {
      persist(items.map((i) => (i.opportunity.id === id ? { ...i, status } : i)));
    },
    [items, persist],
  );

  const toggleChecklist = useCallback(
    (id: string, index: number) => {
      persist(
        items.map((i) => (i.opportunity.id === id ? { ...i, checklist: toggleChecklistItem(i.checklist, index) } : i)),
      );
    },
    [items, persist],
  );

  return { items, loaded, isSaved, add, remove, setStatus, toggleChecklist };
}
