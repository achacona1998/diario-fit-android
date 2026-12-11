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
import {
  addSessionExercise,
  addWorkoutSet,
  beginSession,
  deleteRoutine,
  deleteWorkoutSet,
  finishSession,
  getActiveSession,
  getPlannedWorkoutCount,
  getSettings,
  getWeekStart,
  listAuditLogs,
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
  saveRoutine,
  setSetting,
  updateSessionContext,
  updateSessionNotes,
  updateWorkoutSet,
  type ExerciseTemplate,
  type Routine,
  type SessionContext,
  type WorkoutSession,
  type WorkoutSet,
} from "../database";
import {
  EMPTY_HEADER,
  findPreviousExercise,
  isBodyweightExercise,
  localDateString,
  makeId,
  parseOptionalDecimal,
  type ModalKind,
  type Screen,
} from "../utils/workout";
import { useToast } from "../hooks/useToast";
import { useAnalytics } from "../hooks/useAnalytics";
import { useWorkoutData } from "../hooks/useWorkoutData";
import { useBackups } from "../hooks/useBackups";
import { useExerciseLibrary } from "../hooks/useExerciseLibrary";
import { useRoutineEditor } from "../hooks/useRoutineEditor";
import { useMeasurementsAndPerformance } from "../hooks/useMeasurementsAndPerformance";
import { useSettingsAndProfile } from "../hooks/useSettingsAndProfile";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function useWorkoutController() {
  const {
    toast,
    setToast,
    undoSetSnapshot,
    setUndoSetSnapshot,
    toastTimer,
    notify,
    notifyUndo,
  } = useToast();

  const {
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
  } = useAnalytics();

  const runRef = useRef<
    (action: () => Promise<void>, success?: string) => Promise<void>
  >(async () => {});

  const {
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
    removeSession,
    removeSessionExercise,
  } = useWorkoutData({ runRef });

  const [active, setActive] = useState<WorkoutSession | null>(null);

  const {
    settings,
    setSettings,
    presentationMode,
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
    reminderEnabled,
    setReminderEnabled,
    reminderTime,
    setReminderTime,
    headerDefaults,
    setHeaderDefaults,
    persistSetting,
    togglePresentationMode,
    saveSessionNotes,
    completeOnboarding,
    saveProfile,
    saveReminders,
    requestNotificationPermission,
    synchronizeTrainingReminders,
  } = useSettingsAndProfile({ runRef, refresh });

  const [modal, setModal] = useState<ModalKind>(null);

  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);

  const [exerciseName, setExerciseName] = useState("");

  const [targetSets, setTargetSets] = useState("3");

  const [minReps, setMinReps] = useState("8");

  const [maxReps, setMaxReps] = useState("12");

  const [targetRir, setTargetRir] = useState("2");

  const [targetWeight, setTargetWeight] = useState("");

  const [restSeconds, setRestSeconds] = useState("90");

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
  const restoreRestTimerRef = useRef<(value: string) => Promise<void>>(
    async () => {},
  );

  const [, setElapsedMinuteTick] = useState(0);

  const {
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
  } = useExerciseLibrary({
    exerciseLibrary,
    runRef,
    notify,
    setModal,
    setExerciseName,
    setEditingRoutineId,
  });

  const {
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
    openRoutine,
    openExercise,
    changeExerciseName,
    persistRoutine,
    persistExercise,
    openExerciseGrouping,
    persistExerciseGrouping,
    clearExerciseGrouping,
    duplicateRoutine,
  } = useRoutineEditor({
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
  });

  const {
    editMeasurement,
    setEditMeasurement,
    measureValues,
    setMeasureValues,
    performanceWeight,
    setPerformanceWeight,
    performanceReps,
    setPerformanceReps,
    performanceExercise,
    setPerformanceExercise,
    openMeasurement,
    persistMeasurement,
    persistPerformance,
  } = useMeasurementsAndPerformance({ runRef, notify, setModal });

  const weightUnit = settings.system === "imperial" ? "lb" : "kg";

  const lengthUnit = settings.system === "imperial" ? "in" : "cm";

  const {
    exportBackup,
    exportEncryptedBackup,
    shareTextExport,
    exportSessionsCsv,
    exportMeasurementsCsv,
    exportPdfReport,
    chooseBackup,
  } = useBackups({
    weightUnit,
    lengthUnit,
    profileName,
    run,
    navigateTo,
    cancelRestTimer,
    synchronizeTrainingReminders,
  });

  const todayRoutine = useMemo(
    () =>
      routines.find((routine) => routine.days.includes(new Date().getDay())) ||
      null,
    [routines],
  );

  const lastMeasure = measurements[0] || null;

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
      await restoreRestTimerRef.current(savedSettings.rest_timer || "");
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

  useEffect(() => {
    refreshRef.current = refresh;
  });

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
    };
  }, [setBusy, setError]);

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
  }, [secondsRemaining, notify]);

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

  useEffect(() => {
    runRef.current = run;
  });

  async function removeRoutine(routineId: string) {
    await run(() => deleteRoutine(routineId), "Rutina eliminada.");
  }

  async function saveRoutineOrder(routine: Routine) {
    await run(() => saveRoutine(routine), "Orden de ejercicios guardado.");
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
    const seconds = Math.ceil((endAt - new Date().getTime()) / 1000);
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
    const remaining = Math.ceil((endAt - new Date().getTime()) / 1000);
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
    await setRestTimerDeadline(new Date().getTime() + duration * 1000);
  }

  async function extendRestTimer(seconds: number) {
    const currentEndAt = restEndAtRef.current;
    if (currentEndAt === null || !Number.isFinite(seconds) || seconds <= 0)
      return;
    await setRestTimerDeadline(
      Math.max(currentEndAt, new Date().getTime()) + Math.ceil(seconds) * 1000,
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
    if (parsed.endsAt <= new Date().getTime()) {
      restNotificationIdRef.current = notificationId;
      await cancelRestTimer();
      return;
    }
    restEndAtRef.current = parsed.endsAt;
    restNotificationIdRef.current = notificationId;
    setSecondsRemaining(
      Math.ceil((parsed.endsAt - new Date().getTime()) / 1000),
    );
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

  // Se conserva la última versión de restoreRestTimer en un ref para que
  // refresh (declarada antes) pueda invocarla sin una dependencia circular.
  useEffect(() => {
    restoreRestTimerRef.current = restoreRestTimer;
  });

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
