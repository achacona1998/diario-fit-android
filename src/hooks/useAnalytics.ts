import { useEffect, useMemo, useState } from "react";
import { getWeekStart, listExerciseProgress } from "../database";
import {
  isValidDateInput,
  localDateString,
  type ProgressMetric,
  type ProgressRange,
} from "../utils/workout";
import type { ExerciseProgressPoint } from "../database";

export function useAnalytics() {
  const [progressExercises, setProgressExercises] = useState<string[]>([]);

  const [selectedProgressExercise, setSelectedProgressExercise] = useState("");

  const [progressRange, setProgressRange] = useState<ProgressRange>("month");

  const [progressRangeStartInput, setProgressRangeStartInput] = useState(
    `${localDateString().slice(0, 7)}-01`,
  );

  const [progressRangeEndInput, setProgressRangeEndInput] =
    useState(localDateString());

  const [progressMetric, setProgressMetric] =
    useState<ProgressMetric>("weight");

  const [exerciseProgress, setExerciseProgress] = useState<
    ExerciseProgressPoint[]
  >([]);

  const [progressLoading, setProgressLoading] = useState(false);

  const [progressError, setProgressError] = useState("");

  const progressDateBounds = useMemo(() => {
    const today = localDateString();
    if (progressRange === "week")
      return { startDate: getWeekStart(), endDate: today };
    if (progressRange === "month")
      return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
    if (progressRange === "custom")
      return {
        startDate: progressRangeStartInput,
        endDate: progressRangeEndInput,
      };
    return { startDate: null, endDate: null };
  }, [progressRange, progressRangeStartInput, progressRangeEndInput]);

  useEffect(() => {
    if (!selectedProgressExercise) return;
    const { startDate, endDate } = progressDateBounds;
    if (
      (startDate && !isValidDateInput(startDate)) ||
      (endDate && !isValidDateInput(endDate))
    ) {
      const invalidDateTimer = setTimeout(() => {
        setProgressError("Usa fechas válidas con formato AAAA-MM-DD.");
        setExerciseProgress([]);
        setProgressLoading(false);
      }, 0);
      return () => clearTimeout(invalidDateTimer);
    }
    if (startDate && endDate && startDate > endDate) {
      const invalidRangeTimer = setTimeout(() => {
        setProgressError(
          "La fecha inicial debe ser anterior o igual a la fecha final.",
        );
        setExerciseProgress([]);
        setProgressLoading(false);
      }, 0);
      return () => clearTimeout(invalidRangeTimer);
    }
    let current = true;
    const loadTimer = setTimeout(() => {
      setProgressError("");
      setProgressLoading(true);
      void listExerciseProgress(selectedProgressExercise, startDate, endDate)
        .then((points) => {
          if (current) setExerciseProgress(points);
        })
        .catch((caught: unknown) => {
          if (current)
            setProgressError(
              caught instanceof Error
                ? caught.message
                : "No se pudo cargar el progreso.",
            );
        })
        .finally(() => {
          if (current) setProgressLoading(false);
        });
    }, 0);
    return () => {
      current = false;
      clearTimeout(loadTimer);
    };
  }, [selectedProgressExercise, progressDateBounds]);

  return {
    progressExercises,
    setProgressExercises,
    selectedProgressExercise,
    setSelectedProgressExercise,
    progressRange,
    setProgressRange,
    progressRangeStartInput,
    setProgressRangeStartInput,
    progressRangeEndInput,
    setProgressRangeEndInput,
    progressMetric,
    setProgressMetric,
    exerciseProgress,
    setExerciseProgress,
    progressLoading,
    setProgressLoading,
    progressError,
    setProgressError,
    progressDateBounds,
  };
}
