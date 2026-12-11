import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkoutSet } from "../database";

export type ToastUndoSnapshot = { exerciseId: string; set: WorkoutSet };

export function useToast() {
  const [toast, setToast] = useState("");

  const [undoSetSnapshot, setUndoSetSnapshot] =
    useState<ToastUndoSnapshot | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const notify = useCallback((message: string) => {
    setUndoSetSnapshot(null);
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast("");
      setUndoSetSnapshot(null);
    }, 2600);
  }, []);

  const notifyUndo = useCallback(
    (message: string, snapshot: ToastUndoSnapshot) => {
      setToast(message);
      setUndoSetSnapshot(snapshot);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        setToast("");
        setUndoSetSnapshot(null);
      }, 5000);
    },
    [],
  );

  return {
    toast,
    setToast,
    undoSetSnapshot,
    setUndoSetSnapshot,
    toastTimer,
    notify,
    notifyUndo,
  };
}
