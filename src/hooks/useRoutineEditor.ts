import { useRef, useState } from "react";
import { Alert } from "react-native";
import {
  saveRoutine,
  type ExerciseLibraryEntry,
  type ExerciseTemplate,
  type Routine,
} from "../database";
import { makeId, type ModalKind } from "../utils/workout";
import type { RunRef } from "./useWorkoutData";

export type UseRoutineEditorOptions = {
  routines: Routine[];
  exerciseLibrary: ExerciseLibraryEntry[];
  profileTrainingDays: number[];
  editingRoutineId: string | null;
  setEditingRoutineId: (id: string | null) => void;
  libraryExerciseId: string | null;
  setLibraryExerciseId: (id: string | null) => void;
  exerciseName: string;
  setExerciseName: (name: string) => void;
  targetSets: string;
  setTargetSets: (value: string) => void;
  minReps: string;
  setMinReps: (value: string) => void;
  maxReps: string;
  setMaxReps: (value: string) => void;
  targetRir: string;
  setTargetRir: (value: string) => void;
  targetWeight: string;
  setTargetWeight: (value: string) => void;
  restSeconds: string;
  setRestSeconds: (value: string) => void;
  runRef: RunRef;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
  setModal: (modal: ModalKind) => void;
};

export function useRoutineEditor({
  routines,
  exerciseLibrary,
  profileTrainingDays,
  editingRoutineId,
  setEditingRoutineId,
  libraryExerciseId,
  setLibraryExerciseId,
  exerciseName,
  setExerciseName,
  targetSets,
  setTargetSets,
  minReps,
  setMinReps,
  maxReps,
  setMaxReps,
  targetRir,
  setTargetRir,
  targetWeight,
  setTargetWeight,
  restSeconds,
  setRestSeconds,
  runRef,
  refresh,
  notify,
  setModal,
}: UseRoutineEditorOptions) {
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null,
  );

  const [groupRoutineId, setGroupRoutineId] = useState<string | null>(null);

  const [groupSelectedIds, setGroupSelectedIds] = useState<string[]>([]);

  const [groupType, setGroupType] = useState<"superset" | "circuit">(
    "superset",
  );

  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const [routineName, setRoutineName] = useState("");

  const [routineNotes, setRoutineNotes] = useState("");

  const [routineSaving, setRoutineSaving] = useState(false);
  const routineSavingRef = useRef(false);

  function openRoutine(routine?: Routine) {
    setEditingRoutineId(routine?.id || null);
    setRoutineName(routine?.name || "");
    setRoutineNotes(routine?.notes || "");
    setSelectedDays(routine?.days || profileTrainingDays || []);
    setModal("routine");
  }

  function openExercise(routineId: string, exercise?: ExerciseTemplate) {
    setEditingRoutineId(routineId);
    setEditingExerciseId(exercise?.id || null);
    setLibraryExerciseId(exercise?.libraryExerciseId || null);
    setExerciseName(exercise?.name || "");
    setTargetSets(String(exercise?.targetSets || 3));
    setMinReps(String(exercise?.minReps || 8));
    setMaxReps(String(exercise?.maxReps || 12));
    setTargetRir(String(exercise?.targetRir ?? 2));
    setTargetWeight(exercise?.weight ? String(exercise.weight) : "");
    setRestSeconds(String(exercise?.restSeconds || 90));
    setModal("exercise");
  }

  function changeExerciseName(name: string) {
    setExerciseName(name);
    const selected = exerciseLibrary.find(
      (entry) => entry.id === libraryExerciseId,
    );
    if (selected && selected.name !== name.trim()) setLibraryExerciseId(null);
  }

  async function persistRoutine() {
    if (routineSavingRef.current) return;
    const routine: Routine = {
      id: editingRoutineId || makeId(),
      name: routineName.trim(),
      notes: routineNotes.trim(),
      days: selectedDays,
      exercises:
        routines.find((item) => item.id === editingRoutineId)?.exercises || [],
    };
    if (!routine.name) {
      notify("Escribe un nombre para la rutina.");
      return;
    }
    routineSavingRef.current = true;
    setRoutineSaving(true);
    try {
      await runRef.current(async () => {
        const existing = routines.find((item) => item.id === routine.id);
        const conflicting = routines.filter(
          (item) =>
            item.id !== routine.id &&
            item.days.some((day) => routine.days.includes(day)),
        );
        const reassigned = routines.map((item) =>
          conflicting.some((other) => other.id === item.id)
            ? {
                ...item,
                days: item.days.filter((day) => !routine.days.includes(day)),
              }
            : item,
        );
        for (const item of reassigned) {
          if (item.id === routine.id) continue;
          if (conflicting.some((other) => other.id === item.id))
            await saveRoutine(item);
        }
        await saveRoutine({
          ...routine,
          exercises: existing?.exercises || routine.exercises,
        });
        if (!editingRoutineId) {
          setEditingRoutineId(routine.id);
        } else {
          setModal(null);
        }
      }, "Rutina guardada.");
    } finally {
      routineSavingRef.current = false;
      setRoutineSaving(false);
    }
  }

  async function persistExercise() {
    const min = Number(minReps),
      max = Number(maxReps);
    if (
      !exerciseName.trim() ||
      !Number.isInteger(Number(targetSets)) ||
      Number(targetSets) < 1 ||
      min < 1 ||
      max < min
    ) {
      notify("Revisa nombre, series y rango de repeticiones.");
      return;
    }
    const routine = routines.find((item) => item.id === editingRoutineId);
    if (!routine) return;
    const existingExercise = routine.exercises.find(
      (item) => item.id === editingExerciseId,
    );
    const selectedLibrary = exerciseLibrary.find(
      (item) => item.id === libraryExerciseId,
    );
    const exercise: ExerciseTemplate = {
      id: editingExerciseId || makeId(),
      name: exerciseName.trim(),
      libraryExerciseId:
        selectedLibrary?.name === exerciseName.trim()
          ? libraryExerciseId
          : null,
      targetSets: Number(targetSets),
      minReps: min,
      maxReps: max,
      targetRir: Number(targetRir) || 0,
      weight: targetWeight.trim() ? Number(targetWeight) : null,
      restSeconds: Math.max(15, Number(restSeconds) || 90),
      groupId: existingExercise?.groupId ?? null,
      groupType: existingExercise?.groupType ?? null,
    };
    const exercises = editingExerciseId
      ? routine.exercises.map((item) =>
          item.id === editingExerciseId ? exercise : item,
        )
      : [...routine.exercises, exercise];
    await runRef.current(async () => {
      await saveRoutine({ ...routine, exercises });
      setModal("routine");
    }, "Ejercicio guardado.");
  }

  function openExerciseGrouping(routine: Routine) {
    setGroupRoutineId(routine.id);
    setGroupSelectedIds([]);
    setGroupType("superset");
    setModal("group");
  }

  async function persistExerciseGrouping() {
    const routine = routines.find((item) => item.id === groupRoutineId);
    if (!routine || groupSelectedIds.length < 2) {
      notify("Selecciona al menos dos ejercicios para crear un grupo.");
      return;
    }
    const selected = new Set(groupSelectedIds);
    const replacedGroups = new Set(
      routine.exercises
        .filter((exercise) => selected.has(exercise.id))
        .map((exercise) => exercise.groupId)
        .filter((groupId): groupId is string => Boolean(groupId)),
    );
    const groupId = makeId();
    const exercises = routine.exercises.map((exercise) => {
      if (selected.has(exercise.id)) return { ...exercise, groupId, groupType };
      if (exercise.groupId && replacedGroups.has(exercise.groupId))
        return { ...exercise, groupId: null, groupType: null };
      return exercise;
    });
    await runRef.current(
      async () => {
        await saveRoutine({ ...routine, exercises });
        setModal("routine");
      },
      groupType === "superset" ? "Superserie creada." : "Circuito creado.",
    );
  }

  async function clearExerciseGrouping(routine: Routine, groupId: string) {
    await runRef.current(
      () =>
        saveRoutine({
          ...routine,
          exercises: routine.exercises.map((exercise) =>
            exercise.groupId === groupId
              ? { ...exercise, groupId: null, groupType: null }
              : exercise,
          ),
        }),
      "Grupo eliminado.",
    );
  }

  async function duplicateRoutine(routine: Routine) {
    const groupIds = new Map<string, string>();
    const copy: Routine = {
      ...routine,
      id: makeId(),
      name: `${routine.name} (copia)`,
      days: [],
      exercises: routine.exercises.map((exercise) => {
        const groupId = exercise.groupId
          ? groupIds.get(exercise.groupId) || makeId()
          : null;
        if (exercise.groupId && groupId)
          groupIds.set(exercise.groupId, groupId);
        return { ...exercise, id: makeId(), groupId };
      }),
    };
    try {
      await saveRoutine(copy);
      await refresh();
      openRoutine(copy);
      notify("Copia creada. Asígnale los días que prefieras.");
    } catch (caught) {
      Alert.alert(
        "No se pudo duplicar la rutina",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      );
    }
  }

  return {
    editingExerciseId,
    setEditingExerciseId,
    groupRoutineId,
    setGroupRoutineId,
    groupSelectedIds,
    setGroupSelectedIds,
    groupType,
    setGroupType,
    selectedDays,
    setSelectedDays,
    routineName,
    setRoutineName,
    routineNotes,
    setRoutineNotes,
    routineSaving,
    targetSets,
    setTargetSets,
    minReps,
    setMinReps,
    maxReps,
    setMaxReps,
    targetRir,
    setTargetRir,
    targetWeight,
    setTargetWeight,
    restSeconds,
    setRestSeconds,
    openRoutine,
    openExercise,
    changeExerciseName,
    persistRoutine,
    persistExercise,
    openExerciseGrouping,
    persistExerciseGrouping,
    clearExerciseGrouping,
    duplicateRoutine,
  };
}
