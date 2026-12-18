"use client";

import { useCallback, useEffect, useState } from "react";
import type { CheckResult } from "@/lib/types";

export type SavedItem = CheckResult & { savedAt: string };

// Saved list lives in the browser (localStorage), one list per demo user.
export function useSavedList(userId: string) {
  const key = `opzy:list:${userId}`;
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      setItems(raw ? (JSON.parse(raw) as SavedItem[]) : []);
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
      persist([{ ...result, savedAt: new Date().toISOString() }, ...items]);
    },
    [items, persist],
  );

  const remove = useCallback((id: string) => persist(items.filter((i) => i.opportunity.id !== id)), [items, persist]);

  return { items, loaded, isSaved, add, remove };
}
