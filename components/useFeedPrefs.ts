"use client";

import { useCallback, useEffect, useState } from "react";
import type { OpportunityFeedback } from "@/lib/types";

type Store = {
  dismissed: string[];
  feedback: Record<string, OpportunityFeedback>;
};

const EMPTY: Store = { dismissed: [], feedback: {} };

export function useFeedPrefs(userId: string) {
  const key = `opzy:feed:${userId}`;
  const [store, setStore] = useState<Store>(EMPTY);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        setStore(EMPTY);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<Store>;
      setStore({
        dismissed: Array.isArray(parsed.dismissed) ? parsed.dismissed : [],
        feedback: parsed.feedback && typeof parsed.feedback === "object" ? parsed.feedback : {},
      });
    } catch {
      setStore(EMPTY);
    }
  }, [key]);

  const persist = useCallback(
    (next: Store) => {
      setStore(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    },
    [key],
  );

  const dismiss = useCallback(
    (id: string) => {
      if (store.dismissed.includes(id)) return;
      persist({ ...store, dismissed: [...store.dismissed, id] });
    },
    [store, persist],
  );

  const restoreAll = useCallback(() => {
    persist({ ...store, dismissed: [] });
  }, [store, persist]);

  const setFeedback = useCallback(
    (id: string, patch: Partial<Omit<OpportunityFeedback, "updatedAt">>) => {
      const prev = store.feedback[id] ?? { relevant: null, eligibleConfirmed: null, applied: null, updatedAt: "" };
      persist({
        ...store,
        feedback: {
          ...store.feedback,
          [id]: { ...prev, ...patch, updatedAt: new Date().toISOString() },
        },
      });
    },
    [store, persist],
  );

  return {
    dismissedIds: store.dismissed,
    feedbackById: store.feedback,
    dismiss,
    restoreAll,
    setFeedback,
  };
}
