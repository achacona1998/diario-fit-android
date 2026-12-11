import { useState } from "react";
import {
  saveExerciseLibraryEntry,
  type ExerciseLibraryEntry,
} from "../database";
import { makeId, type ModalKind } from "../utils/workout";
import type { RunRef } from "./useWorkoutData";

export type UseExerciseLibraryOptions = {
  exerciseLibrary: ExerciseLibraryEntry[];
  runRef: RunRef;
  notify: (message: string) => void;
  setModal: (modal: ModalKind) => void;
  setExerciseName: (name: string) => void;
  setEditingRoutineId: (id: string | null) => void;
};

export function useExerciseLibrary({
  exerciseLibrary,
  runRef,
  notify,
  setModal,
  setExerciseName,
  setEditingRoutineId,
}: UseExerciseLibraryOptions) {
  const [libraryExerciseId, setLibraryExerciseId] = useState<string | null>(
    null,
  );

  const [libraryRoutineId, setLibraryRoutineId] = useState<string | null>(null);

  const [libraryUseForSession, setLibraryUseForSession] = useState(false);

  const [librarySearch, setLibrarySearch] = useState("");

  const [libraryMuscleFilter, setLibraryMuscleFilter] = useState("");

  const [libraryFormOpen, setLibraryFormOpen] = useState(false);

  const [libraryEditingId, setLibraryEditingId] = useState<string | null>(null);

  const [libraryName, setLibraryName] = useState("");

  const [libraryMuscleGroup, setLibraryMuscleGroup] = useState("");

  const [libraryEquipment, setLibraryEquipment] = useState("");

  const [libraryInstructions, setLibraryInstructions] = useState("");

  // Tri-estado: null = automático (heurística), true/false = valor explícito.
  const [libraryIsBodyweight, setLibraryIsBodyweight] = useState<
    boolean | null
  >(null);

  function openExerciseLibrary(
    routineId: string | null = null,
    useForSession = false,
  ) {
    setLibraryRoutineId(routineId);
    setLibraryUseForSession(useForSession);
    setLibrarySearch("");
    setLibraryMuscleFilter("");
    setLibraryFormOpen(false);
    setModal("library");
  }

  function closeExerciseLibrary() {
    const targetModal = libraryRoutineId
      ? "exercise"
      : libraryUseForSession
        ? "freeExercise"
        : null;
    setModal(targetModal);
    setLibraryRoutineId(null);
    setLibraryUseForSession(false);
  }

  function openLibraryForm(entry?: ExerciseLibraryEntry) {
    setLibraryEditingId(entry?.id || null);
    setLibraryName(entry?.name || "");
    setLibraryMuscleGroup(entry?.muscleGroup || "");
    setLibraryEquipment(entry?.equipment || "");
    setLibraryInstructions(entry?.instructions || "");
    setLibraryIsBodyweight(entry?.isBodyweight ?? null);

    setLibraryFormOpen(true);
  }

  function selectLibraryEntry(entry: ExerciseLibraryEntry) {
    const targetRoutineId = libraryRoutineId;
    const useForSession = libraryUseForSession;
    setLibraryExerciseId(entry.id);
    setExerciseName(entry.name);
    if (targetRoutineId) {
      setEditingRoutineId(targetRoutineId);
      setModal("exercise");
    } else if (useForSession) {
      setModal("freeExercise");
    }
    setLibraryRoutineId(null);
    setLibraryUseForSession(false);
  }

  async function persistLibraryEntry() {
    if (!libraryName.trim() || !libraryMuscleGroup.trim()) {
      notify("Indica el nombre del ejercicio y su grupo muscular.");
      return;
    }
    const selectAfterCreate =
      !libraryEditingId && Boolean(libraryRoutineId || libraryUseForSession);
    const entry: ExerciseLibraryEntry = {
      id: libraryEditingId || makeId(),
      name: libraryName.trim(),
      muscleGroup: libraryMuscleGroup.trim(),
      equipment: libraryEquipment.trim(),
      instructions: libraryInstructions.trim(),
      isCustom: libraryEditingId
        ? (exerciseLibrary.find((item) => item.id === libraryEditingId)
            ?.isCustom ?? true)
        : true,
      isBodyweight: libraryIsBodyweight,
    };
    await runRef.current(async () => {
      await saveExerciseLibraryEntry(entry);
      setLibraryFormOpen(false);
      setLibraryEditingId(null);
      if (selectAfterCreate) selectLibraryEntry(entry);
    }, "Ejercicio guardado en la biblioteca.");
  }

  return {
    libraryExerciseId,
    setLibraryExerciseId,
    libraryRoutineId,
    setLibraryRoutineId,
    libraryUseForSession,
    setLibraryUseForSession,
    librarySearch,
    setLibrarySearch,
    libraryMuscleFilter,
    setLibraryMuscleFilter,
    libraryFormOpen,
    setLibraryFormOpen,
    libraryEditingId,
    setLibraryEditingId,
    libraryName,
    setLibraryName,
    libraryMuscleGroup,
    setLibraryMuscleGroup,
    libraryEquipment,
    setLibraryEquipment,
    libraryInstructions,
    setLibraryInstructions,
    libraryIsBodyweight,
    setLibraryIsBodyweight,
    openExerciseLibrary,
    closeExerciseLibrary,
    openLibraryForm,
    selectLibraryEntry,
    persistLibraryEntry,
  };
}
