import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { AndroidImportance } from "expo-notifications";
import * as Notifications from "expo-notifications";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  addSessionExercise,
  addWorkoutSet,
  beginSession,
  createManualPerformance,
  deleteRoutine,
  deleteSession,
  deleteSessionExercise,
  deleteWorkoutSet,
  exportDatabaseBackup,
  finishSession,
  getActiveSession,
  getPlannedWorkoutCount,
  getSettings,
  getWeekStart,
  importDatabaseBackup,
  listAuditLogs,
  listExerciseProgress,
  listExerciseLibrary,
  listMeasurements,
  listPersonalRecords,
  listPerformanceRecords,
  listProgressExerciseNames,
  listRecentSessions,
  listRoutines,
  listSessionsForWeek,
  listWeeklyMuscleVolume,
  listWeeklySessionCounts,
  restoreWorkoutSet,
  saveMeasurement,
  saveExerciseLibraryEntry,
  saveRoutine,
  setSetting,
  updateSessionContext,
  updateSessionNotes,
  updateWorkoutSet,
  type AuditLogEntry,
  type ExerciseTemplate,
  type ExerciseProgressPoint,
  type ExerciseLibraryEntry,
  type PersonalRecord,
  type Measurement,
  type PerformanceRecord,
  type Routine,
  type SessionContext,
  type WorkoutSession,
  type WorkoutSet,
  type WeeklyMuscleVolume,
  type WeeklySessionCount,
} from "../database";
import {
  EMPTY_HEADER,
  MEASURE_FIELDS,
  SET_TYPE_LABELS,
  csvRow,
  displayNumber,
  escapeHtml,
  findPreviousExercise,
  formatDate,
  isBodyweightExercise,
  isValidDateInput,
  localDateString,
  makeId,
  parseNullable,
  parseOptionalDecimal,
  sessionDuration,
  type HeaderDefaults,
  type ModalKind,
  type ProgressMetric,
  type ProgressRange,
  type Screen,
} from "../utils/workout";
import {
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
} from "../utils/backupEncryption";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function useWorkoutController() {
  const [busy, setBusy] = useState(true);

  const [error, setError] = useState("");

  const [routines, setRoutines] = useState<Routine[]>([]);

  const [exerciseLibrary, setExerciseLibrary] = useState<
    ExerciseLibraryEntry[]
  >([]);

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);

  const [weekSessions, setWeekSessions] = useState<WorkoutSession[]>([]);

  const [measurements, setMeasurements] = useState<Measurement[]>([]);

  const [records, setRecords] = useState<PerformanceRecord[]>([]);

  const [personalRecords, setPersonalRecords] = useState<PersonalRecord[]>([]);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [weeklyMuscleVolume, setWeeklyMuscleVolume] = useState<
    WeeklyMuscleVolume[]
  >([]);

  const [weeklySessionCounts, setWeeklySessionCounts] = useState<
    WeeklySessionCount[]
  >([]);

  const [plannedWorkoutCount, setPlannedWorkoutCount] = useState(0);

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

  const [active, setActive] = useState<WorkoutSession | null>(null);

  const [settings, setSettings] = useState<Record<string, string>>({});
  const presentationMode = settings.presentation_mode === "true";
  const presentationModeToggleRef = useRef(false);

  const [profileName, setProfileName] = useState("");

  const [profileTrainingDays, setProfileTrainingDays] = useState<number[]>([]);

  const [showOnboarding, setShowOnboarding] = useState(false);

  const [onboardingName, setOnboardingName] = useState("");

  const [onboardingWeight, setOnboardingWeight] = useState("");

  const [onboardingSystem, setOnboardingSystem] = useState<
    "metric" | "imperial"
  >("metric");

  const [onboardingDays, setOnboardingDays] = useState<number[]>([]);

  const [onboardingSaving, setOnboardingSaving] = useState(false);

  const [modal, setModal] = useState<ModalKind>(null);

  const [routineSaving, setRoutineSaving] = useState(false);
  const routineSavingRef = useRef(false);

  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);

  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null,
  );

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

  const [groupRoutineId, setGroupRoutineId] = useState<string | null>(null);

  const [groupSelectedIds, setGroupSelectedIds] = useState<string[]>([]);

  const [groupType, setGroupType] = useState<"superset" | "circuit">(
    "superset",
  );

  const [editMeasurement, setEditMeasurement] = useState<Measurement | null>(
    null,
  );

  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const [routineName, setRoutineName] = useState("");

  const [routineNotes, setRoutineNotes] = useState("");

  const [exerciseName, setExerciseName] = useState("");

  const [targetSets, setTargetSets] = useState("3");

  const [minReps, setMinReps] = useState("8");

  const [maxReps, setMaxReps] = useState("12");

  const [targetRir, setTargetRir] = useState("2");

  const [targetWeight, setTargetWeight] = useState("");

  const [restSeconds, setRestSeconds] = useState("90");

  const [measureValues, setMeasureValues] = useState<Record<string, string>>(
    {},
  );

  const [performanceWeight, setPerformanceWeight] = useState("");

  const [performanceReps, setPerformanceReps] = useState("");

  const [performanceExercise, setPerformanceExercise] = useState("");

  const [conclusion, setConclusion] = useState("");

  const [energyRating, setEnergyRating] = useState<number | null>(null);

  const [sleepHoursInput, setSleepHoursInput] = useState("");

  const [waterMlInput, setWaterMlInput] = useState("");

  const [discomfortInput, setDiscomfortInput] = useState("");

  const [supplementsInput, setSupplementsInput] = useState("");

  const [sessionContextExpanded, setSessionContextExpanded] = useState(true);

  const [sessionContextError, setSessionContextError] = useState("");

  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const restEndAtRef = useRef<number | null>(null);
  const restNotificationIdRef = useRef<string | null>(null);
  const restTimerRestoredRef = useRef(false);

  const [, setElapsedMinuteTick] = useState(0);

  const [undoSetSnapshot, setUndoSetSnapshot] = useState<{
    exerciseId: string;
    set: WorkoutSet;
  } | null>(null);

  const [toast, setToast] = useState("");

  const [reminderEnabled, setReminderEnabled] = useState(false);

  const [reminderTime, setReminderTime] = useState("18:00");

  const [headerDefaults, setHeaderDefaults] =
    useState<HeaderDefaults>(EMPTY_HEADER);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const weightUnit = settings.system === "imperial" ? "lb" : "kg";

  const lengthUnit = settings.system === "imperial" ? "in" : "cm";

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

  const todayRoutine = useMemo(
    () =>
      routines.find((routine) => routine.days.includes(new Date().getDay())) ||
      null,
    [routines],
  );

  const lastMeasure = measurements[0] || null;

  function notify(message: string) {
    setUndoSetSnapshot(null);
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast("");
      setUndoSetSnapshot(null);
    }, 2600);
  }

  function notifyUndo(
    message: string,
    snapshot: { exerciseId: string; set: WorkoutSet },
  ) {
    setToast(message);
    setUndoSetSnapshot(snapshot);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast("");
      setUndoSetSnapshot(null);
    }, 5000);
  }

  async function refresh() {
    const firstAnalyticsWeek = new Date(`${getWeekStart()}T12:00:00`);
    firstAnalyticsWeek.setDate(firstAnalyticsWeek.getDate() - 7 * 7);
    const analyticsStartDate = localDateString(firstAnalyticsWeek);
    const [
      routineList,
      recent,
      thisWeek,
      measurementList,
      performanceList,
      current,
      savedSettings,
      exerciseNames,
      library,
      recordList,
      muscleVolume,
      sessionCounts,
      plannedCount,
      auditList,
    ] = await Promise.all([
      listRoutines(),
      listRecentSessions(),
      listSessionsForWeek(),
      listMeasurements(),
      listPerformanceRecords(),
      getActiveSession(),
      getSettings(),
      listProgressExerciseNames(),
      listExerciseLibrary(),
      listPersonalRecords(),
      listWeeklyMuscleVolume(analyticsStartDate),
      listWeeklySessionCounts(analyticsStartDate),
      getPlannedWorkoutCount(),
      listAuditLogs(),
    ]);
    setRoutines(routineList);
    setExerciseLibrary(library);
    setSessions(recent);
    setWeekSessions(thisWeek);
    setMeasurements(measurementList);
    setRecords(performanceList);
    setPersonalRecords(recordList);
    setAuditLogs(auditList);
    setWeeklyMuscleVolume(muscleVolume);
    setWeeklySessionCounts(sessionCounts);
    setPlannedWorkoutCount(plannedCount);
    setProgressExercises(exerciseNames);
    setSelectedProgressExercise(
      (currentName) =>
        exerciseNames.find(
          (name) =>
            name.toLocaleLowerCase("es") ===
            currentName.toLocaleLowerCase("es"),
        ) ||
        exerciseNames[0] ||
        "",
    );
    setActive(current);
    setSettings(savedSettings);
    if (!restTimerRestoredRef.current)
      await restoreRestTimer(savedSettings.rest_timer || "");
    const profile = JSON.parse(savedSettings.profile || "null") as {
      name?: unknown;
      trainingDays?: unknown;
    } | null;
    if (profile && typeof profile.name === "string" && profile.name.trim()) {
      setProfileName(profile.name);
      setProfileTrainingDays(
        Array.isArray(profile.trainingDays)
          ? profile.trainingDays.filter(
              (day): day is number =>
                Number.isInteger(day) && day >= 0 && day <= 6,
            )
          : [],
      );
      setOnboardingName(profile.name);
      setOnboardingSystem(
        savedSettings.system === "imperial" ? "imperial" : "metric",
      );
      setShowOnboarding(false);
    } else {
      setOnboardingSystem(
        savedSettings.system === "imperial" ? "imperial" : "metric",
      );
      setShowOnboarding(true);
    }
    setReminderEnabled(
      JSON.parse(savedSettings.reminder || '{"enabled":false}').enabled,
    );
    setReminderTime(
      JSON.parse(savedSettings.reminder || '{"time":"18:00"}').time || "18:00",
    );
    setHeaderDefaults({
      ...EMPTY_HEADER,
      ...JSON.parse(savedSettings.header_defaults || "{}"),
    });
  }

  const readSessionContext = useCallback((): {
    context: SessionContext | null;
    error: string;
  } => {
    const sleepText = sleepHoursInput.trim();
    const waterText = waterMlInput.trim();
    const sleepHours = parseOptionalDecimal(sleepText);
    const waterMl = parseOptionalDecimal(waterText);
    if (
      sleepText &&
      (!/^\d+(?:[.,]\d+)?$/.test(sleepText) ||
        sleepHours === null ||
        sleepHours > 24)
    ) {
      return {
        context: null,
        error: "El sueño debe estar entre 0 y 24 horas.",
      };
    }
    if (
      waterText &&
      (!/^\d+$/.test(waterText) ||
        waterMl === null ||
        !Number.isInteger(waterMl))
    ) {
      return {
        context: null,
        error: "El agua debe indicarse como un número entero de mililitros.",
      };
    }
    return {
      context: {
        energyRating,
        sleepHours,
        discomfortNotes: discomfortInput.trim(),
        waterMl,
        supplements: supplementsInput.trim(),
      },
      error: "",
    };
  }, [
    energyRating,
    sleepHoursInput,
    waterMlInput,
    discomfortInput,
    supplementsInput,
  ]);

  // Carga inicial única: se conserva la última versión de refresh en un ref para
  // no exigirla como dependencia y evitar reejecutar el efecto en cada render.
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    const startupTimer = setTimeout(() => {
      void refreshRef
        .current()
        .catch((caught: unknown) =>
          setError(
            caught instanceof Error
              ? caught.message
              : "No se pudo abrir la base local.",
          ),
        )
        .finally(() => setBusy(false));
    }, 0);
    return () => {
      clearTimeout(startupTimer);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const syncTimer = setTimeout(() => {
      setEnergyRating(active?.energyRating ?? null);
      setSleepHoursInput(
        active?.sleepHours === null || active?.sleepHours === undefined
          ? ""
          : String(active.sleepHours),
      );
      setWaterMlInput(
        active?.waterMl === null || active?.waterMl === undefined
          ? ""
          : String(active.waterMl),
      );
      setDiscomfortInput(active?.discomfortNotes || "");
      setSupplementsInput(active?.supplements || "");
      setSessionContextError("");
      setSessionContextExpanded(true);
    }, 0);
    return () => clearTimeout(syncTimer);
  }, [
    active?.id,
    active?.energyRating,
    active?.sleepHours,
    active?.waterMl,
    active?.discomfortNotes,
    active?.supplements,
  ]);

  useEffect(() => {
    if (!active) return;
    const { context, error: validationError } = readSessionContext();
    if (!context) {
      const errorTimer = setTimeout(
        () => setSessionContextError(validationError),
        0,
      );
      return () => clearTimeout(errorTimer);
    }
    const clearErrorTimer = setTimeout(() => setSessionContextError(""), 0);
    const timer = setTimeout(() => {
      void updateSessionContext(active.id, context).catch((caught: unknown) => {
        setSessionContextError(
          caught instanceof Error
            ? caught.message
            : "No se pudo guardar el contexto de la sesión.",
        );
        setSessionContextExpanded(true);
      });
    }, 500);
    return () => {
      clearTimeout(clearErrorTimer);
      clearTimeout(timer);
    };
  }, [
    active,
    energyRating,
    sleepHoursInput,
    waterMlInput,
    discomfortInput,
    supplementsInput,
    readSessionContext,
  ]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setElapsedMinuteTick((tick) => tick + 1),
      60_000,
    );
    return () => clearInterval(timer);
  }, [active]);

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

  useEffect(() => {
    if (secondsRemaining === null) return;
    const updateRemaining = () => {
      const endAt = restEndAtRef.current;
      if (endAt === null) {
        setSecondsRemaining(null);
        return;
      }
      const remaining = Math.ceil((endAt - Date.now()) / 1000);
      if (remaining <= 0) {
        restEndAtRef.current = null;
        restNotificationIdRef.current = null;
        setSecondsRemaining(null);
        void setSetting("rest_timer", "").catch((caught: unknown) =>
          Alert.alert(
            "Temporizador",
            caught instanceof Error
              ? `El descanso terminó, pero no se pudo limpiar su estado: ${caught.message}`
              : "El descanso terminó, pero no se pudo limpiar su estado.",
          ),
        );
        notify("Descanso terminado. ¡A por la siguiente serie!");
        return;
      }
      setSecondsRemaining(remaining);
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [secondsRemaining]);

  async function run(action: () => Promise<void>, success?: string) {
    try {
      await action();
      await refresh();
      if (success) notify(success);
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "Ocurrió un error inesperado.";
      setError(message);
      Alert.alert("No se pudo completar", message);
    }
  }

  async function removeRoutine(routineId: string) {
    await run(() => deleteRoutine(routineId), "Rutina eliminada.");
  }

  async function removeSession(sessionId: string) {
    await run(() => deleteSession(sessionId), "Sesión eliminada.");
  }

  async function removeSessionExercise(exerciseId: string) {
    await run(() => deleteSessionExercise(exerciseId));
  }

  async function saveRoutineOrder(routine: Routine) {
    await run(() => saveRoutine(routine), "Orden de ejercicios guardado.");
  }

  async function persistSetting(key: string, value: string) {
    await setSetting(key, value);
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function togglePresentationMode() {
    if (presentationModeToggleRef.current) return;
    presentationModeToggleRef.current = true;
    const enabled = !presentationMode;
    const value = String(enabled);
    try {
      await setSetting("presentation_mode", value);
      setSettings((current) => ({ ...current, presentation_mode: value }));
      Alert.alert(
        "Modo presentación",
        enabled ? "Activado en este dispositivo." : "Desactivado.",
      );
    } finally {
      presentationModeToggleRef.current = false;
    }
  }

  async function saveSessionNotes(
    sessionId: string,
    exerciseId: string,
    notes: string,
  ) {
    await updateSessionNotes(sessionId, exerciseId, notes);
  }

  async function completeOnboarding() {
    const name = onboardingName.trim();
    const weight =
      onboardingWeight.trim() === "" ? null : Number(onboardingWeight);
    if (!name) {
      Alert.alert(
        "Falta tu nombre",
        "Escribe cómo quieres que te llamemos en la app.",
      );
      return;
    }
    if (weight !== null && (!Number.isFinite(weight) || weight <= 0)) {
      Alert.alert(
        "Revisa el peso",
        "El peso debe ser un número mayor que cero, o puedes dejarlo en blanco.",
      );
      return;
    }
    setOnboardingSaving(true);
    try {
      await setSetting("system", onboardingSystem);
      await setSetting(
        "profile",
        JSON.stringify({ name, trainingDays: onboardingDays }),
      );
      if (weight !== null) {
        const now = new Date();
        const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        await saveMeasurement({
          id: makeId(),
          date,
          weekStart: getWeekStart(),
          weight,
          bodyFat: null,
          chest: null,
          shoulders: null,
          rightArm: null,
          leftArm: null,
          waist: null,
          hips: null,
          rightThigh: null,
          leftThigh: null,
          rightCalf: null,
          leftCalf: null,
        });
      }
      await refresh();
    } catch (caught) {
      Alert.alert(
        "No se pudo guardar tu perfil",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      );
    } finally {
      setOnboardingSaving(false);
    }
  }

  async function saveProfile() {
    const name = profileName.trim();
    if (!name) {
      Alert.alert(
        "Falta tu nombre",
        "El nombre del perfil no puede quedar vacío.",
      );
      return;
    }
    await run(async () => {
      await setSetting(
        "profile",
        JSON.stringify({ name, trainingDays: profileTrainingDays }),
      );
    }, "Perfil actualizado.");
  }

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
    await run(async () => {
      await saveExerciseLibraryEntry(entry);
      setLibraryFormOpen(false);
      setLibraryEditingId(null);
      if (selectAfterCreate) selectLibraryEntry(entry);
    }, "Ejercicio guardado en la biblioteca.");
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
      await run(async () => {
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
    await run(async () => {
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
    await run(
      async () => {
        await saveRoutine({ ...routine, exercises });
        setModal("routine");
      },
      groupType === "superset" ? "Superserie creada." : "Circuito creado.",
    );
  }

  async function clearExerciseGrouping(routine: Routine, groupId: string) {
    await run(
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

  async function startWorkout(routine: Routine | null) {
    if (active) {
      navigateTo("Entrenar");
      return;
    }
    if (routine && routine.exercises.length === 0) {
      notify("La rutina está vacía. Añade ejercicios antes de iniciarla.");
      return;
    }
    const reminder = JSON.parse(settings.reminder || "{}");
    const trainingOf =
      headerDefaults.trainingOfMode === "none"
        ? ""
        : headerDefaults.trainingOfMode === "perDay"
          ? reminder.trainingOfByDay?.[new Date().getDay()] ||
            headerDefaults.trainingOf
          : headerDefaults.trainingOf;
    await run(async () => {
      await beginSession(routine, {
        trainingOf,
        block: headerDefaults.block,
        mesocycle: headerDefaults.mesocycle,
        microcycle: headerDefaults.microcycle,
      });
      navigateTo("Entrenar");
    }, "Sesión iniciada. Se guardará en este teléfono.");
  }

  async function saveSet(set: WorkoutSet) {
    await updateWorkoutSet(set);
    await refresh();
  }

  async function removeSetWithUndo(set: WorkoutSet, exerciseId: string) {
    try {
      await deleteWorkoutSet(set.id, exerciseId);
      await refresh();
      notifyUndo("Serie eliminada", { exerciseId, set });
    } catch (caught) {
      Alert.alert(
        "No se pudo eliminar",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      );
    }
  }

  async function undoSetRemoval() {
    if (!undoSetSnapshot) return;
    const snapshot = undoSetSnapshot;
    setUndoSetSnapshot(null);
    try {
      await restoreWorkoutSet(snapshot.exerciseId, snapshot.set);
      await refresh();
      notify("Serie restaurada.");
    } catch (caught) {
      setUndoSetSnapshot(snapshot);
      Alert.alert(
        "No se pudo restaurar la serie",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      );
    }
  }

  async function copyPreviousSet(set: WorkoutSet, previous: WorkoutSet) {
    await saveSet({
      ...set,
      weight: previous.weight,
      reps: previous.reps,
      rir: previous.rir,
      restSeconds: previous.restSeconds,
    });
    notify(`Serie ${set.setNumber} copiada.`);
  }

  async function cancelScheduledRestNotifications(knownId: string | null) {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const pending = scheduled.filter(
      (item) =>
        item.content.data?.category === "rest" ||
        (knownId !== null && item.identifier === knownId),
    );
    await Promise.all(
      pending.map((item) =>
        Notifications.cancelScheduledNotificationAsync(item.identifier),
      ),
    );
  }

  async function clearRestTimer(cancelNotification: boolean) {
    const notificationId = restNotificationIdRef.current;
    restEndAtRef.current = null;
    restNotificationIdRef.current = null;
    setSecondsRemaining(null);
    const errors: string[] = [];
    if (cancelNotification) {
      try {
        await cancelScheduledRestNotifications(notificationId);
      } catch (caught) {
        errors.push(
          caught instanceof Error
            ? `No se pudo cancelar el aviso: ${caught.message}`
            : "No se pudo cancelar el aviso.",
        );
      }
    }
    try {
      await setSetting("rest_timer", "");
    } catch (caught) {
      errors.push(
        caught instanceof Error
          ? `No se pudo guardar el estado del temporizador: ${caught.message}`
          : "No se pudo guardar el estado del temporizador.",
      );
    }
    if (errors.length) Alert.alert("Temporizador", errors.join("\n"));
  }

  async function cancelRestTimer() {
    await clearRestTimer(true);
  }

  async function scheduleRestNotification(
    endAt: number,
    allowPermissionRequest = true,
  ): Promise<string | null> {
    await Notifications.setNotificationChannelAsync("rest", {
      name: "Descanso de series",
      importance: AndroidImportance.MAX,
      sound: "default",
    });
    const permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted) {
      if (!allowPermissionRequest || !permissions.canAskAgain) return null;
      if (!(await requestNotificationPermission())) return null;
    }
    const seconds = Math.ceil((endAt - Date.now()) / 1000);
    if (seconds <= 0) return null;
    return Notifications.scheduleNotificationAsync({
      content: {
        title: "Diario Fit",
        body: "Terminó tu descanso. ¡A por la siguiente serie!",
        data: { category: "rest", endAt },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: "rest",
      },
    });
  }

  async function setRestTimerDeadline(endAt: number) {
    const remaining = Math.ceil((endAt - Date.now()) / 1000);
    if (!Number.isFinite(endAt) || remaining <= 0) {
      await cancelRestTimer();
      return;
    }
    const previousNotificationId = restNotificationIdRef.current;
    restEndAtRef.current = endAt;
    restNotificationIdRef.current = null;
    setSecondsRemaining(remaining);
    try {
      await cancelScheduledRestNotifications(previousNotificationId);
    } catch {
      notify("No se pudo cancelar un aviso de descanso anterior.");
    }
    let notificationId: string | null = null;
    let notificationFailed = false;
    try {
      notificationId = await scheduleRestNotification(endAt);
    } catch {
      notificationFailed = true;
      notify(
        "El temporizador está activo, pero no se pudo programar el aviso.",
      );
    }
    restNotificationIdRef.current = notificationId;
    try {
      await setSetting(
        "rest_timer",
        JSON.stringify({ endsAt: endAt, notificationId }),
      );
    } catch (caught) {
      Alert.alert(
        "Temporizador",
        caught instanceof Error
          ? `El descanso está activo, pero no se pudo guardar para restaurarlo al abrir la app: ${caught.message}`
          : "El descanso está activo, pero no se pudo guardar para restaurarlo al abrir la app.",
      );
    }
    if (!notificationId && !notificationFailed)
      notify(
        "Descanso iniciado. Activa las notificaciones para recibir el aviso al terminar.",
      );
  }

  async function startRestTimer(seconds: number) {
    const duration = Number.isFinite(seconds)
      ? Math.max(0, Math.ceil(seconds))
      : 0;
    if (duration <= 0) {
      await cancelRestTimer();
      return;
    }
    await setRestTimerDeadline(Date.now() + duration * 1000);
  }

  async function extendRestTimer(seconds: number) {
    const currentEndAt = restEndAtRef.current;
    if (currentEndAt === null || !Number.isFinite(seconds) || seconds <= 0)
      return;
    await setRestTimerDeadline(
      Math.max(currentEndAt, Date.now()) + Math.ceil(seconds) * 1000,
    );
  }

  async function restoreRestTimer(value: string) {
    if (restTimerRestoredRef.current || !value) {
      restTimerRestoredRef.current = true;
      return;
    }
    restTimerRestoredRef.current = true;
    let parsed: { endsAt?: unknown; notificationId?: unknown } | null = null;
    try {
      const candidate: unknown = JSON.parse(value);
      if (typeof candidate === "object" && candidate !== null)
        parsed = candidate as { endsAt?: unknown; notificationId?: unknown };
    } catch {
      parsed = null;
    }
    if (
      !parsed ||
      typeof parsed.endsAt !== "number" ||
      !Number.isFinite(parsed.endsAt)
    ) {
      await cancelRestTimer();
      Alert.alert(
        "Temporizador",
        "El estado guardado del descanso no es válido y se ha limpiado.",
      );
      return;
    }
    const notificationId =
      typeof parsed.notificationId === "string" ? parsed.notificationId : null;
    if (parsed.endsAt <= Date.now()) {
      restNotificationIdRef.current = notificationId;
      await cancelRestTimer();
      return;
    }
    restEndAtRef.current = parsed.endsAt;
    restNotificationIdRef.current = notificationId;
    setSecondsRemaining(Math.ceil((parsed.endsAt - Date.now()) / 1000));
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const existing = scheduled.find(
        (item) =>
          (notificationId !== null && item.identifier === notificationId) ||
          (item.content.data?.category === "rest" &&
            Number(item.content.data.endAt) === parsed?.endsAt),
      );
      let restoredNotificationId = existing?.identifier ?? null;
      if (!existing) {
        await cancelScheduledRestNotifications(notificationId);
        restoredNotificationId = await scheduleRestNotification(
          parsed.endsAt,
          false,
        );
      }
      restNotificationIdRef.current = restoredNotificationId;
      await setSetting(
        "rest_timer",
        JSON.stringify({
          endsAt: parsed.endsAt,
          notificationId: restoredNotificationId,
        }),
      );
    } catch (caught) {
      Alert.alert(
        "Temporizador restaurado",
        caught instanceof Error
          ? `La cuenta atrás continúa, pero no se pudo sincronizar el aviso: ${caught.message}`
          : "La cuenta atrás continúa, pero no se pudo sincronizar el aviso.",
      );
    }
  }

  async function completeSet(set: WorkoutSet) {
    const owner = active?.exercises.find((exercise) =>
      exercise.sets.some((candidate) => candidate.id === set.id),
    );
    const ownerLibrary = owner?.libraryExerciseId
      ? exerciseLibrary.find((entry) => entry.id === owner.libraryExerciseId)
      : undefined;
    const bodyweight = owner
      ? isBodyweightExercise({
          name: owner.name,
          equipment: owner.equipment,
          isBodyweight: ownerLibrary?.isBodyweight,
        })
      : false;
    if (
      set.reps === null ||
      set.reps < 1 ||
      (!bodyweight && set.weight === null)
    ) {
      notify(
        bodyweight
          ? "Registra las repeticiones antes de completar la serie."
          : "Registra el peso y las repeticiones antes de completar la serie.",
      );
      return;
    }
    await startRestTimer(set.restSeconds);
  }

  async function requestNotificationPermission() {
    await Notifications.setNotificationChannelAsync("rest", {
      name: "Descanso de series",
      importance: AndroidImportance.MAX,
      sound: "default",
    });
    await Notifications.setNotificationChannelAsync("training", {
      name: "Entrenamientos",
      importance: AndroidImportance.DEFAULT,
    });
    const currentPermission = await Notifications.getPermissionsAsync();
    if (currentPermission.granted) return true;
    if (!currentPermission.canAskAgain) {
      Alert.alert(
        "Permiso pendiente",
        "Android no concedió las notificaciones. Puedes habilitarlas después en Ajustes del teléfono.",
      );
      return false;
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permiso pendiente",
        "Android no concedió las notificaciones. Puedes habilitarlas después en Ajustes del teléfono.",
      );
      return false;
    }
    return true;
  }

  async function synchronizeTrainingReminders(reminder: {
    enabled?: boolean;
    days?: number[];
    time?: string;
  }) {
    const time = reminder.time || "18:00";
    if (reminder.enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw new Error("Indica una hora válida en formato HH:MM.");
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((item) => item.content.data?.category === "training")
        .map((item) =>
          Notifications.cancelScheduledNotificationAsync(item.identifier),
        ),
    );
    if (!reminder.enabled) return;
    await Notifications.setNotificationChannelAsync("training", {
      name: "Entrenamientos",
      importance: AndroidImportance.DEFAULT,
    });
    const [hour, minute] = time.split(":").map(Number);
    for (const weekday of reminder.days || [1, 3, 5]) {
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Diario Fit",
          body: "Hoy toca entrenar. Tu rutina te espera; recuerda hidratarte.",
          data: { category: "training" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: weekday === 0 ? 1 : weekday + 1,
          hour,
          minute,
          channelId: "training",
        },
      });
    }
  }

  async function saveReminders(
    enabled: boolean,
    time = reminderTime,
    selectedDays?: number[],
  ) {
    const reminder = JSON.parse(settings.reminder || '{"days":[1,3,5]}');
    reminder.enabled = enabled;
    reminder.time = time;
    if (selectedDays) reminder.days = selectedDays;
    if (enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw new Error("Indica una hora válida en formato HH:MM.");
    if (enabled && !(await requestNotificationPermission())) {
      setReminderEnabled(false);
      reminder.enabled = false;
      await synchronizeTrainingReminders(reminder);
      await setSetting("reminder", JSON.stringify(reminder));
      return;
    }
    await synchronizeTrainingReminders(reminder);
    await setSetting("reminder", JSON.stringify(reminder));
  }

  async function completeWorkout() {
    if (!active) return;
    if (active.exercises.length === 0) {
      notify(
        "La sesión está vacía. Añade ejercicios o elimínala si no entrenaste.",
      );
      return;
    }
    const { context, error: validationError } = readSessionContext();
    if (!context) {
      setSessionContextError(validationError);
      setSessionContextExpanded(true);
      notify(validationError);
      return;
    }
    await run(async () => {
      await updateSessionContext(active.id, context);
      await updateSessionNotes(active.id, "", conclusion);
      await finishSession(active.id);
      await cancelRestTimer();
      setConclusion("");
      navigateTo("Inicio");
    }, "Sesión completada y guardada.");
  }

  function openMeasurement(measurement?: Measurement) {
    setEditMeasurement(measurement || null);
    const values: Record<string, string> = {};
    MEASURE_FIELDS.forEach(({ key }) => {
      const value = measurement?.[key];
      values[String(key)] =
        value === null || value === undefined ? "" : String(value);
    });
    setMeasureValues(values);
    setModal("measure");
  }

  async function persistMeasurement() {
    if (!Object.values(measureValues).some((value) => value.trim() !== "")) {
      notify("Añade al menos una medida.");
      return;
    }
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const measure: Measurement = {
      id: editMeasurement?.id || makeId(),
      date,
      weekStart: editMeasurement?.weekStart || getWeekStart(),
      weight: parseNullable(measureValues.weight),
      bodyFat: parseNullable(measureValues.bodyFat),
      chest: parseNullable(measureValues.chest),
      shoulders: parseNullable(measureValues.shoulders),
      rightArm: parseNullable(measureValues.rightArm),
      leftArm: parseNullable(measureValues.leftArm),
      waist: parseNullable(measureValues.waist),
      hips: parseNullable(measureValues.hips),
      rightThigh: parseNullable(measureValues.rightThigh),
      leftThigh: parseNullable(measureValues.leftThigh),
      rightCalf: parseNullable(measureValues.rightCalf),
      leftCalf: parseNullable(measureValues.leftCalf),
    };
    await run(
      async () => {
        await saveMeasurement(measure);
        setModal(null);
      },
      editMeasurement ? "Medición semanal actualizada." : "Medidas guardadas.",
    );
  }

  async function persistPerformance() {
    const weight = Number(performanceWeight),
      reps = Number(performanceReps);
    if (!performanceExercise.trim() || weight <= 0 || reps < 1) {
      notify("Escribe un ejercicio, peso y repeticiones válidos.");
      return;
    }
    await run(async () => {
      await createManualPerformance({
        id: makeId(),
        date: new Date().toISOString(),
        exerciseName: performanceExercise.trim(),
        weight,
        reps,
        type: "manual",
        source: "manual",
        sessionId: null,
      });
      setModal(null);
      setPerformanceExercise("");
      setPerformanceWeight("");
      setPerformanceReps("");
    }, "Marca registrada.");
  }

  async function exportBackup() {
    const directory = FileSystem.cacheDirectory;
    if (!directory)
      throw new Error("No se encontró una carpeta local para crear la copia.");
    const filename = `diario-fit-${new Date().toISOString().slice(0, 10)}.json`;
    const uri = `${directory}${filename}`;
    await FileSystem.writeAsStringAsync(uri, await exportDatabaseBackup());
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    await Sharing.shareAsync(uri, {
      mimeType: "application/json",
      dialogTitle: "Guardar copia de Diario Fit",
    });
  }

  async function exportEncryptedBackup(password: string) {
    const encryptedContent = await encryptBackup(
      await exportDatabaseBackup(),
      password,
    );
    await shareTextExport(
      `diario-fit-cifrada-${new Date().toISOString().slice(0, 10)}.json`,
      encryptedContent,
      "application/json",
    );
  }

  async function shareTextExport(
    filename: string,
    content: string,
    mimeType: string,
  ) {
    const directory = FileSystem.cacheDirectory;
    if (!directory)
      throw new Error(
        "No se encontró una carpeta local para crear la exportación.",
      );
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    const uri = `${directory}${filename}`;
    await FileSystem.writeAsStringAsync(uri, content);
    await Sharing.shareAsync(uri, {
      mimeType,
      dialogTitle: "Guardar exportación de Diario Fit",
    });
  }

  async function exportSessionsCsv() {
    const allSessions = await listRecentSessions(null);
    const rows = [
      csvRow([
        "Fecha",
        "Sesión",
        "N.º de sesión",
        "Entrenamiento de",
        "Bloque",
        "Mesociclo",
        "Microciclo",
        "Ejercicio",
        "Grupo muscular",
        "Equipo",
        "Serie",
        "Tipo de serie",
        "Peso",
        "Unidad de peso",
        "Repeticiones",
        "RIR",
        "Descanso (s)",
        "Notas del ejercicio",
        "Energía (1-5)",
        "Sueño (h)",
        "Agua (ml)",
        "Suplementos",
        "Molestias",
        "Conclusiones",
      ]),
    ];
    for (const session of allSessions) {
      const base = [
        session.date,
        session.name,
        session.sessionNumber,
        session.trainingOf,
        session.block,
        session.mesocycle,
        session.microcycle,
      ];
      if (session.exercises.length === 0)
        rows.push(
          csvRow([
            ...base,
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            session.energyRating,
            session.sleepHours,
            session.waterMl,
            session.supplements,
            session.discomfortNotes,
            session.conclusions,
          ]),
        );
      for (const exercise of session.exercises) {
        const sets = exercise.sets.length ? exercise.sets : [null];
        for (const set of sets) {
          rows.push(
            csvRow([
              ...base,
              exercise.name,
              exercise.muscleGroup,
              exercise.equipment,
              set?.setNumber ?? "",
              set?.type ? SET_TYPE_LABELS[set.type] : "",
              set?.weight,
              weightUnit,
              set?.reps,
              set?.rir,
              set?.restSeconds,
              exercise.notes,
              session.energyRating,
              session.sleepHours,
              session.waterMl,
              session.supplements,
              session.discomfortNotes,
              session.conclusions,
            ]),
          );
        }
      }
    }
    const filename = `diario-fit-sesiones-${localDateString()}.csv`;
    await shareTextExport(filename, `\uFEFF${rows.join("\r\n")}`, "text/csv");
  }

  async function exportMeasurementsCsv() {
    const allMeasurements = await listMeasurements();
    const rows = [
      csvRow([
        "Fecha",
        "Semana desde",
        `Peso corporal (${weightUnit})`,
        "Grasa corporal (%)",
        `Pecho (${lengthUnit})`,
        `Hombros (${lengthUnit})`,
        `Brazo derecho (${lengthUnit})`,
        `Brazo izquierdo (${lengthUnit})`,
        `Cintura (${lengthUnit})`,
        `Cadera (${lengthUnit})`,
        `Muslo derecho (${lengthUnit})`,
        `Muslo izquierdo (${lengthUnit})`,
        `Pantorrilla derecha (${lengthUnit})`,
        `Pantorrilla izquierda (${lengthUnit})`,
      ]),
    ];
    for (const item of allMeasurements)
      rows.push(
        csvRow([
          item.date,
          item.weekStart,
          item.weight,
          item.bodyFat,
          item.chest,
          item.shoulders,
          item.rightArm,
          item.leftArm,
          item.waist,
          item.hips,
          item.rightThigh,
          item.leftThigh,
          item.rightCalf,
          item.leftCalf,
        ]),
      );
    const filename = `diario-fit-medidas-${localDateString()}.csv`;
    await shareTextExport(filename, `\uFEFF${rows.join("\r\n")}`, "text/csv");
  }

  async function exportPdfReport() {
    const [reportSessions, allMeasurements] = await Promise.all([
      listRecentSessions(50),
      listMeasurements(),
    ]);
    const sessionRows = reportSessions
      .map((session) => {
        const exerciseList = session.exercises
          .map((exercise) => {
            const sets = exercise.sets
              .filter((set) => set.reps !== null)
              .map((set) =>
                set.weight === null
                  ? `${set.reps} reps${set.rir === null ? "" : ` · RIR ${displayNumber(set.rir)}`}`
                  : `${displayNumber(set.weight)} ${weightUnit} × ${set.reps} reps${set.rir === null ? "" : ` · RIR ${displayNumber(set.rir)}`}`,
              )
              .join("; ");
            return `<li><strong>${escapeHtml(exercise.name)}</strong>${sets ? `: ${escapeHtml(sets)}` : ""}</li>`;
          })
          .join("");
        return `<tr><td>${escapeHtml(formatDate(session.date))}</td><td>${escapeHtml(session.name)}</td><td>${escapeHtml(sessionDuration(session))}</td><td><ul>${exerciseList}</ul></td><td>${escapeHtml(session.conclusions)}</td></tr>`;
      })
      .join("");
    const measurementRows = allMeasurements
      .slice(0, 12)
      .map(
        (item) =>
          `<tr><td>${escapeHtml(formatDate(item.date))}</td><td>${escapeHtml(item.weight === null ? "—" : `${displayNumber(item.weight)} ${weightUnit}`)}</td><td>${escapeHtml(item.bodyFat === null ? "—" : `${displayNumber(item.bodyFat)} %`)}</td><td>${escapeHtml(item.waist === null ? "—" : `${displayNumber(item.waist)} ${lengthUnit}`)}</td><td>${escapeHtml(item.chest === null ? "—" : `${displayNumber(item.chest)} ${lengthUnit}`)}</td></tr>`,
      )
      .join("");
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
      body{font-family:Arial,sans-serif;color:#17211d;padding:24px;font-size:11px}
      h1{color:#173c2a;margin-bottom:4px}h2{color:#20734b;margin-top:24px}
      p{color:#626e65}table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #dfe7df;padding:7px;vertical-align:top;text-align:left}
      th{background:#e6f4eb;color:#173c2a}ul{margin:0;padding-left:16px}li{margin:0 0 4px}
      .small{font-size:9px;color:#626e65}
    </style></head><body>
      <h1>Diario Fit</h1><p>Informe generado el ${escapeHtml(formatDate(localDateString()))}${profileName ? ` · ${escapeHtml(profileName)}` : ""}</p>
      <p class="small">Sesiones completadas más recientes (máximo 50) y medidas semanales más recientes (máximo 12).</p>
      <h2>Sesiones</h2><table><thead><tr><th>Fecha</th><th>Sesión</th><th>Duración</th><th>Ejercicios y series</th><th>Conclusiones</th></tr></thead><tbody>${sessionRows || "<tr><td colspan='5'>Aún no hay sesiones completadas.</td></tr>"}</tbody></table>
      <h2>Medidas corporales</h2><table><thead><tr><th>Fecha</th><th>Peso</th><th>Grasa</th><th>Cintura</th><th>Pecho</th></tr></thead><tbody>${measurementRows || "<tr><td colspan='5'>Aún no hay medidas registradas.</td></tr>"}</tbody></table>
    </body></html>`;
    const file = await Print.printToFileAsync({ html });
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Guardar informe de Diario Fit",
    });
  }

  async function chooseBackup(password: string) {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["application/json", "text/json", "text/plain"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled) return;
    const file = picked.assets[0];
    if (!file) throw new Error("No se pudo leer el archivo seleccionado.");
    const pickedContent = await FileSystem.readAsStringAsync(file.uri);
    const content = isEncryptedBackup(pickedContent)
      ? await decryptBackup(pickedContent, password)
      : pickedContent;
    Alert.alert(
      "Reemplazar datos locales",
      "La restauración reemplazará rutinas, sesiones, medidas y marcas actuales. Exporta una copia antes si quieres conservarlos.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar copia",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              await importDatabaseBackup(content);
              await cancelRestTimer();
              const restoredSettings = await getSettings();
              const restoredReminder = JSON.parse(
                restoredSettings.reminder || '{"enabled":false}',
              );
              try {
                await synchronizeTrainingReminders(restoredReminder);
              } catch (caught) {
                Alert.alert(
                  "Copia restaurada",
                  caught instanceof Error
                    ? `Los datos se restauraron, pero no se pudieron actualizar los recordatorios: ${caught.message}`
                    : "Los datos se restauraron, pero no se pudieron actualizar los recordatorios.",
                );
              }
              navigateTo("Inicio");
            }, "Copia restaurada."),
        },
      ],
    );
  }

  async function addSet(exercise: WorkoutSession["exercises"][number]) {
    const previousCurrentWeight = [...exercise.sets]
      .reverse()
      .find((set) => set.weight !== null)?.weight;
    const nextSetNumber =
      Math.max(0, ...exercise.sets.map((set) => set.setNumber)) + 1;
    const previousExercise = findPreviousExercise(exercise, sessions)?.exercise;
    const previousHistoricalWeight =
      previousExercise?.sets.find(
        (set) => set.setNumber === nextSetNumber && set.weight !== null,
      )?.weight ??
      previousExercise?.sets.filter((set) => set.weight !== null).at(-1)
        ?.weight;
    const initialWeight =
      previousCurrentWeight ?? previousHistoricalWeight ?? null;
    await run(
      () => addWorkoutSet(exercise.id, exercise.restSeconds, initialWeight),
      "Serie añadida.",
    );
  }

  async function addFreeExercise() {
    if (!active || !exerciseName.trim()) return;
    const selectedLibrary = exerciseLibrary.find(
      (item) => item.id === libraryExerciseId,
    );
    const exercise: ExerciseTemplate = {
      id: makeId(),
      name: exerciseName.trim(),
      libraryExerciseId:
        selectedLibrary?.name === exerciseName.trim()
          ? libraryExerciseId
          : null,
      targetSets: Number(targetSets) || 3,
      minReps: Number(minReps) || 8,
      maxReps: Number(maxReps) || 12,
      targetRir: Number(targetRir) || 2,
      weight: targetWeight.trim() ? Number(targetWeight) : null,
      restSeconds: Number(restSeconds) || 90,
    };
    await run(async () => {
      await addSessionExercise(active.id, exercise);
      setModal(null);
      setExerciseName("");
    }, "Ejercicio añadido a la sesión.");
  }

  function navigateTo(screen: Screen) {
    switch (screen) {
      case "Inicio":
        router.push("/(tabs)");
        break;
      case "Rutinas":
        router.push("/(tabs)/routines");
        break;
      case "Entrenar":
        router.push("/(tabs)/workout");
        break;
      case "Sesiones":
        router.push("/(tabs)/sessions");
        break;
      case "Progreso":
        router.push("/(tabs)/progress");
        break;
      case "Ajustes":
        router.push("/settings");
        break;
    }
  }

  return {
    busy,
    setBusy,
    error,
    setError,
    routines,
    setRoutines,
    exerciseLibrary,
    setExerciseLibrary,
    sessions,
    setSessions,
    weekSessions,
    setWeekSessions,
    measurements,
    setMeasurements,
    records,
    setRecords,
    personalRecords,
    setPersonalRecords,
    auditLogs,
    setAuditLogs,
    weeklyMuscleVolume,
    setWeeklyMuscleVolume,
    weeklySessionCounts,
    setWeeklySessionCounts,
    plannedWorkoutCount,
    setPlannedWorkoutCount,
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
    active,
    setActive,
    settings,
    setSettings,
    presentationMode,
    togglePresentationMode,
    profileName,
    setProfileName,
    profileTrainingDays,
    setProfileTrainingDays,
    showOnboarding,
    setShowOnboarding,
    onboardingName,
    setOnboardingName,
    onboardingWeight,
    setOnboardingWeight,
    onboardingSystem,
    setOnboardingSystem,
    onboardingDays,
    setOnboardingDays,
    onboardingSaving,
    setOnboardingSaving,
    modal,
    setModal,
    routineSaving,
    editingRoutineId,
    setEditingRoutineId,
    editingExerciseId,
    setEditingExerciseId,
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
    groupRoutineId,
    setGroupRoutineId,
    groupSelectedIds,
    setGroupSelectedIds,
    groupType,
    setGroupType,
    editMeasurement,
    setEditMeasurement,
    selectedDays,
    setSelectedDays,
    routineName,
    setRoutineName,
    routineNotes,
    setRoutineNotes,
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
    measureValues,
    setMeasureValues,
    performanceWeight,
    setPerformanceWeight,
    performanceReps,
    setPerformanceReps,
    performanceExercise,
    setPerformanceExercise,
    conclusion,
    setConclusion,
    energyRating,
    setEnergyRating,
    sleepHoursInput,
    setSleepHoursInput,
    waterMlInput,
    setWaterMlInput,
    discomfortInput,
    setDiscomfortInput,
    supplementsInput,
    setSupplementsInput,
    sessionContextExpanded,
    setSessionContextExpanded,
    sessionContextError,
    setSessionContextError,
    secondsRemaining,
    setElapsedMinuteTick,
    undoSetSnapshot,
    setUndoSetSnapshot,
    toast,
    setToast,
    reminderEnabled,
    setReminderEnabled,
    reminderTime,
    setReminderTime,
    headerDefaults,
    setHeaderDefaults,
    toastTimer,
    weightUnit,
    lengthUnit,
    progressDateBounds,
    getWeekStart,
    todayRoutine,
    lastMeasure,
    notify,
    notifyUndo,
    refresh,
    readSessionContext,
    run,
    removeRoutine,
    removeSession,
    removeSessionExercise,
    saveRoutineOrder,
    persistSetting,
    saveSessionNotes,
    completeOnboarding,
    saveProfile,
    openRoutine,
    openExercise,
    changeExerciseName,
    openExerciseLibrary,
    closeExerciseLibrary,
    openLibraryForm,
    selectLibraryEntry,
    persistLibraryEntry,
    persistRoutine,
    persistExercise,
    openExerciseGrouping,
    persistExerciseGrouping,
    clearExerciseGrouping,
    duplicateRoutine,
    startWorkout,
    saveSet,
    removeSetWithUndo,
    undoSetRemoval,
    copyPreviousSet,
    completeSet,
    extendRestTimer,
    cancelRestTimer,
    requestNotificationPermission,
    synchronizeTrainingReminders,
    saveReminders,
    completeWorkout,
    openMeasurement,
    persistMeasurement,
    persistPerformance,
    exportBackup,
    exportEncryptedBackup,
    shareTextExport,
    exportSessionsCsv,
    exportMeasurementsCsv,
    exportPdfReport,
    chooseBackup,
    addSet,
    addFreeExercise,
    navigateTo,
  };
}

export type WorkoutContextValue = ReturnType<typeof useWorkoutController>;
export const WorkoutContext = createContext<WorkoutContextValue | null>(null);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const value = useWorkoutController();
  return (
    <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>
  );
}
