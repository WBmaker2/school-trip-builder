import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldTripFormInput, FieldTripPlan, SavedPlanSnapshot } from "../types/fieldTrip";
import { storageManager } from "../services/storageManager";

const MAX_HISTORY = 30;

interface UsePlanHistoryOptions {
  initialPlan: FieldTripPlan | null;
  form: FieldTripFormInput;
  onAutoSaved: (snapshots: SavedPlanSnapshot[]) => void;
}

export function usePlanHistory({
  initialPlan,
  form,
  onAutoSaved,
}: UsePlanHistoryOptions) {
  const [plan, setPlanState] = useState<FieldTripPlan | null>(initialPlan);
  const [past, setPast] = useState<FieldTripPlan[]>([]);
  const [future, setFuture] = useState<FieldTripPlan[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(
    initialPlan?.updatedAt ?? null
  );

  const formRef = useRef(form);
  formRef.current = form;

  const isFirstMount = useRef(true);

  /**
   * Replaces the active plan without pushing to undo stack (used for load/generate/import).
   */
  const replacePlan = useCallback((next: FieldTripPlan | null) => {
    setPlanState(next);
    setPast([]);
    setFuture([]);
    if (next) {
      setLastSavedAt(next.updatedAt);
    }
  }, []);

  /**
   * Applies an edit to the active plan while recording undo history.
   */
  const updatePlan = useCallback(
    (updater: (prev: FieldTripPlan) => FieldTripPlan) => {
      setPlanState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (next === prev) return prev;
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setPlanState((current) => {
        if (current) {
          setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
        }
        return previous;
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPlanState((current) => {
        if (current) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
        }
        return next;
      });
      return prevFuture.slice(1);
    });
  }, []);

  // Debounced auto-save to localStorage (600ms)
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (!plan) return;

    const timer = window.setTimeout(() => {
      const updated = storageManager.savePlanSnapshot(plan, formRef.current);
      setLastSavedAt(new Date().toISOString());
      onAutoSaved(updated);
    }, 600);

    return () => window.clearTimeout(timer);
  }, [plan, onAutoSaved]);

  // Global keyboard shortcuts (Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z, Ctrl+Y) outside text inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (past.length > 0) {
          e.preventDefault();
          undo();
        }
      } else if (
        (e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y"
      ) {
        if (future.length > 0) {
          e.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [past.length, future.length, undo, redo]);

  return {
    plan,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    lastSavedAt,
    replacePlan,
    updatePlan,
    undo,
    redo,
  };
}
