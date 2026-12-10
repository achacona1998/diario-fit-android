import type {
  ExerciseTemplate,
  Measurement,
  PerformanceRecord,
  Routine,
  SetType,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from "../database";

export type Screen =
  | "Inicio"
  | "Rutinas"
  | "Entrenar"
  | "Sesiones"
  | "Progreso"
  | "Ajustes";

export type ModalKind =
  | "routine"
  | "exercise"
  | "measure"
  | "performance"
  | "freeExercise"
  | "group"
  | "library"
  | null;

export type ProgressRange = "week" | "month" | "custom" | "all";

export type ProgressMetric = "weight" | "reps" | "volume" | "1rm";

export const SET_TYPE_LABELS: Record<SetType, string> = {
  normal: "Normal",
  warmup: "Calentamiento",
  dropset: "Drop set",
};

export type WeeklyCoachInsight = {
  id: string;
  title: string;
  detail: string;
};

export type HeaderDefaults = {
  trainingOfMode: "global" | "perDay" | "none";
  trainingOf: string;
  block: number;
  mesocycle: number;
  microcycle: number;
};

export const WEEKDAYS = [
  { index: 1, title: "Lunes", short: "Lun" },
  { index: 2, title: "Martes", short: "Mar" },
  { index: 3, title: "Miércoles", short: "Mié" },
  { index: 4, title: "Jueves", short: "Jue" },
  { index: 5, title: "Viernes", short: "Vie" },
  { index: 6, title: "Sábado", short: "Sáb" },
  { index: 0, title: "Domingo", short: "Dom" },
];

export const ENERGY_LEVELS = ["Muy baja", "Baja", "Normal", "Alta", "Muy alta"];

export const EMPTY_HEADER: HeaderDefaults = {
  trainingOfMode: "global",
  trainingOf: "General",
  block: 1,
  mesocycle: 1,
  microcycle: 1,
};

export const MEASURE_FIELDS: {
  key: keyof Measurement;
  label: string;
  unit: string;
}[] = [
  { key: "weight", label: "Peso corporal", unit: "kg" },
  { key: "bodyFat", label: "Grasa corporal", unit: "%" },
  { key: "chest", label: "Pecho", unit: "cm" },
  { key: "shoulders", label: "Hombros", unit: "cm" },
  { key: "rightArm", label: "Brazo derecho", unit: "cm" },
  { key: "leftArm", label: "Brazo izquierdo", unit: "cm" },
  { key: "waist", label: "Cintura", unit: "cm" },
  { key: "hips", label: "Cadera", unit: "cm" },
  { key: "rightThigh", label: "Muslo derecho", unit: "cm" },
  { key: "leftThigh", label: "Muslo izquierdo", unit: "cm" },
  { key: "rightCalf", label: "Pantorrilla derecha", unit: "cm" },
  { key: "leftCalf", label: "Pantorrilla izquierda", unit: "cm" },
];

export function makeId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

export function formatDate(
  value: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return new Intl.DateTimeFormat(
    "es",
    options || { day: "numeric", month: "short", year: "numeric" },
  ).format(date);
}

export function localDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isValidDateInput(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return (
    date.getUTCFullYear() === Number(match[1]) &&
    date.getUTCMonth() === Number(match[2]) - 1 &&
    date.getUTCDate() === Number(match[3])
  );
}

export function weekdayName(day: number): string {
  return WEEKDAYS.find((item) => item.index === day)?.title || "Día";
}

export function displayNumber(
  value: number | null | undefined,
  digits = 1,
): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value)))
    return "—";
  return new Intl.NumberFormat("es", { maximumFractionDigits: digits }).format(
    Number(value),
  );
}

function dateOffset(value: string, days: number): string {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

export function buildWeeklyCoachInsights({
  sessions,
  weekSessions,
  routines,
  profileTrainingDays,
  records,
  measurements,
  weekStart,
  weightUnit,
}: {
  sessions: WorkoutSession[];
  weekSessions: WorkoutSession[];
  routines: Routine[];
  profileTrainingDays: number[];
  records: PerformanceRecord[];
  measurements: Measurement[];
  weekStart: string;
  weightUnit: string;
}): WeeklyCoachInsight[] {
  const trainingDays = new Set(
    profileTrainingDays.length
      ? profileTrainingDays
      : routines.flatMap((routine) => routine.days),
  );
  const goal = trainingDays.size;
  const completed = weekSessions.length;
  const remaining = Math.max(0, goal - completed);
  const insights: WeeklyCoachInsight[] = [
    {
      id: "consistency",
      title: goal ? `${completed} de ${goal} sesiones` : "Plan semanal",
      detail: goal
        ? remaining
          ? `Has completado ${completed} sesiones. Te faltan ${remaining} para alcanzar tu objetivo semanal.`
          : "Objetivo semanal alcanzado. Mantén el ritmo que te resulte sostenible."
        : "Define tus días de entrenamiento o asigna rutinas para medir tu constancia.",
    },
  ];

  const volumesBetween = (startDate: string, endDate: string) => {
    const volumes = new Map<string, number>();
    for (const session of sessions) {
      const sessionDate = session.date.slice(0, 10);
      if (
        session.status !== "completed" ||
        sessionDate < startDate ||
        sessionDate > endDate
      )
        continue;
      for (const exercise of session.exercises) {
        const volume = exercise.sets.reduce((total, set) => {
          if (
            set.weight === null ||
            set.reps === null ||
            !Number.isFinite(set.weight) ||
            !Number.isFinite(set.reps) ||
            set.weight < 0 ||
            set.reps < 0
          )
            return total;
          return total + set.weight * set.reps;
        }, 0);
        if (volume > 0) {
          const group = exercise.muscleGroup?.trim() || "Sin clasificar";
          volumes.set(group, (volumes.get(group) || 0) + volume);
        }
      }
    }
    return volumes;
  };

  const weekdayOffset =
    (new Date(`${localDateString()}T12:00:00`).getDay() + 6) % 7;
  let volumeDetail =
    "Aún no hay dos periodos comparables para interpretar el volumen por grupo.";
  if (weekdayOffset > 0) {
    const currentEnd = dateOffset(weekStart, weekdayOffset - 1);
    const previousStart = dateOffset(weekStart, -7);
    const previousEnd = dateOffset(currentEnd, -7);
    const currentVolumes = volumesBetween(weekStart, currentEnd);
    const previousVolumes = volumesBetween(previousStart, previousEnd);
    const comparisons = [...currentVolumes.keys()]
      .map((group) => ({
        group,
        current: currentVolumes.get(group) || 0,
        previous: previousVolumes.get(group) || 0,
      }))
      .filter((item) => item.current > 0 && item.previous > 0)
      .sort(
        (left, right) =>
          Math.abs(right.current - right.previous) -
          Math.abs(left.current - left.previous),
      );
    const largestChange = comparisons[0];
    if (largestChange) {
      const changePercent =
        ((largestChange.current - largestChange.previous) /
          largestChange.previous) *
        100;
      volumeDetail =
        Math.abs(changePercent) < 5
          ? `El volumen de ${largestChange.group} se mantuvo estable frente a los mismos días de la semana pasada.`
          : `El volumen de ${largestChange.group} ${changePercent > 0 ? "subió" : "bajó"} ${displayNumber(Math.abs(changePercent), 0)}% frente a los mismos días de la semana pasada.`;
    }
  }

  const weekSessionIds = new Set(weekSessions.map((session) => session.id));
  const weeklyRecord = records
    .filter(
      (record) =>
        record.source === "auto" &&
        record.sessionId !== null &&
        weekSessionIds.has(record.sessionId),
    )
    .sort((left, right) => right.date.localeCompare(left.date))[0];
  const recordDetail = weeklyRecord
    ? weeklyRecord.weight > 0
      ? `Récord detectado: ${weeklyRecord.exerciseName}, ${displayNumber(weeklyRecord.weight, 2)} ${weightUnit} × ${weeklyRecord.reps} reps.`
      : `Récord detectado: ${weeklyRecord.exerciseName}, ${weeklyRecord.reps} reps (peso corporal).`
    : "No se registraron récords nuevos esta semana.";
  insights.push({
    id: "training",
    title: "Entrenamiento",
    detail: `${volumeDetail} ${recordDetail}`,
  });

  const weightReadings = measurements
    .filter((measurement) => measurement.weight !== null)
    .slice(0, 6);
  if (weightReadings.length >= 6) {
    const average = (readings: Measurement[]) =>
      readings.reduce((total, item) => total + Number(item.weight), 0) /
      readings.length;
    const recentAverage = average(weightReadings.slice(0, 3));
    const previousAverage = average(weightReadings.slice(3, 6));
    const change = Math.round((recentAverage - previousAverage) * 10) / 10;
    const trend =
      change === 0
        ? "se mantuvo estable"
        : `${change > 0 ? "subió" : "bajó"} ${displayNumber(Math.abs(change))}`;
    insights.push({
      id: "body-weight",
      title: "Tendencia corporal",
      detail: `El promedio de tus últimas tres mediciones es ${displayNumber(recentAverage)} ${weightUnit}; ${trend} frente a las tres anteriores.`,
    });
  }

  return insights;
}

export function csvRow(values: (string | number | null | undefined)[]): string {
  return values
    .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
    .join(",");
}

export function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] || character,
  );
}

export function formatDuration(
  startedAt: string,
  endedAt: string | null,
): string {
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const minutes = Math.max(
    0,
    Math.floor((end - new Date(startedAt).getTime()) / 60_000),
  );
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

export function sessionDuration(session: WorkoutSession): string {
  if (session.status !== "in_progress" && !session.endedAt)
    return "No disponible";
  return formatDuration(session.startedAt, session.endedAt);
}

export function parseOptionalDecimal(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function bestSet(sets: WorkoutSet[]): WorkoutSet | null {
  return sets
    .filter(
      (set) =>
        set.type !== "warmup" && set.weight !== null && set.reps !== null,
    )
    .reduce<WorkoutSet | null>((best, set) => {
      if (
        !best ||
        (set.weight || 0) > (best.weight || 0) ||
        ((set.weight || 0) === (best.weight || 0) &&
          (set.reps || 0) > (best.reps || 0))
      )
        return set;
      return best;
    }, null);
}

export function findPreviousExercise(
  exercise: WorkoutExercise,
  sessions: WorkoutSession[],
): { exercise: WorkoutExercise; session: WorkoutSession } | null {
  const exerciseName = exercise.name.trim().toLocaleLowerCase("es");
  for (const session of sessions) {
    const previousExercise = session.exercises.find(
      (item) =>
        (exercise.libraryExerciseId &&
          item.libraryExerciseId === exercise.libraryExerciseId) ||
        item.name.trim().toLocaleLowerCase("es") === exerciseName,
    );
    if (previousExercise) return { exercise: previousExercise, session };
  }
  return null;
}

// Equipamiento que admite carga externa: descarta el peso corporal "mixto".
const EXTERNAL_LOAD =
  /(barra|mancuerna|máquina|maquina|polea|rack|disco|kettlebell|banda|elástic|elastic|lastre|chaleco|mochila|pesa)/;
// Máquinas o variantes con resistencia/asistencia: no cuentan como peso corporal puro.
const MACHINE_OR_ASSISTED =
  /(máquina|maquina|polea|rack|multipower|smith|lastre|chaleco|mochila|asistida|asistido|gravitron|con peso)/;
const BODYWEIGHT_EQUIPMENT = /\b(peso corporal|peso propio|bodyweight)\b/;
// Ejercicios intrínsecamente de peso corporal aunque su equipo sea una barra fija.
const BODYWEIGHT_NAME =
  /(dominadas?|pull[\s-]?ups?|chin[\s-]?ups?|fondos?|\bdips?\b|flexi[oó]n(?:es)?|push[\s-]?ups?|lagartijas?|planchas?|\bplanks?\b|abdominales?|crunch|sit[\s-]?ups?|remo invertido|australianas?|muscle[\s-]?up|hollow hold|mountain climbers?|burpees?|jumping jacks?)/;

export function isBodyweightExercise(exercise: {
  name: string;
  equipment?: string | null;
  // Valor explícito de la biblioteca: tiene prioridad sobre la heurística.
  isBodyweight?: boolean | null;
}): boolean {
  if (typeof exercise.isBodyweight === "boolean") return exercise.isBodyweight;
  const nameText = exercise.name.toLocaleLowerCase("es");
  const equipmentText = (exercise.equipment || "").toLocaleLowerCase("es");
  const fullText = `${equipmentText} ${nameText}`;
  // Nombres intrínsecos (dominadas, flexiones, planchas…): peso corporal salvo que
  // se indique resistencia añadida o asistencia (máquina, lastre, banda…).
  if (BODYWEIGHT_NAME.test(nameText) && !MACHINE_OR_ASSISTED.test(fullText)) {
    return true;
  }
  // Equipo declarado como peso corporal (ej. Plancha) sin carga externa asociada.
  return (
    BODYWEIGHT_EQUIPMENT.test(equipmentText) &&
    !EXTERNAL_LOAD.test(equipmentText)
  );
}

// Ejercicios isométricos o medidos "por tiempo": la unidad registrada son segundos.
const TIMED_NAME =
  /(planchas?|\bplanks?\b|isom[eé]tric|hollow[\s-]?hold|wall[\s-]?sit|sentadilla en (la )?pared|silla en (la )?pared|colgad[oa]s?|dead[\s-]?hang|static[\s-]?hold|copenhagen|puente isom)/;

export function isTimedExercise(exercise: { name: string }): boolean {
  return TIMED_NAME.test(exercise.name.toLocaleLowerCase("es"));
}

export function buildProgressionSuggestion({
  exercise,
  sessions,
  weightUnit,
  energyRating,
  sleepHours,
}: {
  exercise: WorkoutExercise;
  sessions: WorkoutSession[];
  weightUnit: string;
  energyRating: number | null;
  sleepHours: number | null;
}): string {
  const exerciseName = exercise.name.trim().toLocaleLowerCase("es");
  const history = sessions
    .filter((session) => session.status === "completed")
    .sort((left, right) => right.date.localeCompare(left.date))
    .flatMap((session) => {
      const historicalExercise = session.exercises.find(
        (item) =>
          (exercise.libraryExerciseId &&
            item.libraryExerciseId === exercise.libraryExerciseId) ||
          item.name.trim().toLocaleLowerCase("es") === exerciseName,
      );
      if (!historicalExercise) return [];
      const sets = historicalExercise.sets
        .filter(
          (set) =>
            set.reps !== null &&
            Number.isFinite(set.reps) &&
            set.reps >= 0 &&
            (set.weight === null ||
              (Number.isFinite(set.weight) && set.weight >= 0)),
        )
        .slice(0, exercise.targetSets);
      if (!sets.length) return [];
      const complete = sets.length >= exercise.targetSets;
      const readyToProgress =
        complete &&
        sets.every(
          (set) =>
            set.reps !== null &&
            set.reps >= exercise.maxReps &&
            set.rir !== null &&
            set.rir > exercise.targetRir,
        );
      const belowTarget = sets.some(
        (set) =>
          (set.reps !== null && set.reps < exercise.minReps) ||
          (set.rir !== null && set.rir < exercise.targetRir),
      );
      return [
        {
          bestWeight: bestSet(sets)?.weight ?? null,
          readyToProgress,
          belowTarget,
        },
      ];
    })
    .slice(0, 3);

  if (!history.length)
    return "Sin historial suficiente. Registra la carga inicial; la app no cambiará el peso automáticamente.";

  const latestWeight = history[0].bestWeight;
  const loadLabel =
    latestWeight !== null && latestWeight > 0
      ? `${displayNumber(latestWeight)} ${weightUnit}`
      : "la misma carga (peso corporal)";
  const recentSleepReadings = sessions
    .filter(
      (session) =>
        session.status === "completed" && session.sleepHours !== null,
    )
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 3)
    .map((session) => session.sleepHours)
    .filter((hours): hours is number => hours !== null);
  const usualSleep =
    recentSleepReadings.length >= 2
      ? recentSleepReadings.reduce((total, hours) => total + hours, 0) /
        recentSleepReadings.length
      : null;
  const sleepBelowUsual =
    sleepHours !== null && usualSleep !== null && sleepHours < usualSleep;
  const recoveryNotes = [
    energyRating !== null && energyRating <= 2
      ? `energía ${energyRating}/5`
      : null,
    sleepBelowUsual && sleepHours !== null && usualSleep !== null
      ? `${displayNumber(sleepHours)} h de sueño, bajo tu promedio reciente de ${displayNumber(usualSleep)} h`
      : null,
  ].filter((note): note is string => note !== null);
  if (recoveryNotes.length) {
    return `Propuesta: mantén ${loadLabel} y revisa cómo te sientes antes de progresar. Motivo: registraste ${recoveryNotes.join(" y ")} en esta sesión.`;
  }

  if (
    history.length >= 2 &&
    history.slice(0, 2).every((item) => item.readyToProgress)
  ) {
    const bodyweightExercise = isBodyweightExercise(exercise);
    if (bodyweightExercise || latestWeight === null || latestWeight <= 0) {
      const timedExercise = isTimedExercise(exercise);
      const target = exercise.maxReps + 2;
      const unit = timedExercise ? "segundos" : "repeticiones";
      return `Propuesta: sube a ${target} ${unit} por serie o pasa a una variante más difícil. Motivo: alcanzaste el rango objetivo en dos sesiones con peso corporal o sin carga; no se sugiere añadir carga.`;
    }
    const step = weightUnit === "kg" ? 1.25 : 2.5;
    return `Propuesta: prueba ${displayNumber(latestWeight + step, 2)} ${weightUnit}. Motivo: completaste todas las series en el máximo del rango y con RIR superior al objetivo en las dos últimas sesiones. Confirma la carga antes de usarla.`;
  }

  const insufficientSessions = history.length < 2;
  const belowTarget = history.slice(0, 2).some((item) => item.belowTarget);
  const reason = insufficientSessions
    ? "solo hay una sesión comparable; reúne otra para confirmar la tendencia"
    : belowTarget
      ? "alguna serie quedó bajo el rango o el RIR objetivo"
      : "la progresión aún no se repite en dos sesiones consecutivas";
  return `Propuesta: mantén ${loadLabel} e intenta completar el rango con el RIR objetivo. Motivo: ${reason}.`;
}

export function buildStagnationHint({
  exercise,
  sessions,
  weightUnit,
}: {
  exercise: WorkoutExercise;
  sessions: WorkoutSession[];
  weightUnit: string;
}): string | null {
  const bodyweight = isBodyweightExercise(exercise);
  const timed = isTimedExercise(exercise);
  const exerciseName = exercise.name.trim().toLocaleLowerCase("es");
  const history = sessions
    .filter((session) => session.status === "completed")
    .sort((left, right) => right.date.localeCompare(left.date))
    .flatMap((session) => {
      const historical = session.exercises.find(
        (item) =>
          (exercise.libraryExerciseId &&
            item.libraryExerciseId === exercise.libraryExerciseId) ||
          item.name.trim().toLocaleLowerCase("es") === exerciseName,
      );
      if (!historical) return [];
      const sets = historical.sets.filter((set) => set.reps !== null);
      if (!sets.length) return [];
      return [
        {
          bestWeight: sets.reduce(
            (max, set) => Math.max(max, set.weight ?? 0),
            0,
          ),
          bestReps: sets.reduce((max, set) => Math.max(max, set.reps ?? 0), 0),
        },
      ];
    })
    .slice(0, 3);
  if (history.length < 3) return null;
  const useReps = bodyweight || timed;
  const metric = history.map((item) =>
    useReps ? item.bestReps : item.bestWeight,
  );
  if (metric.every((value) => value <= 0)) return null;
  const [latest, middle, oldest] = metric;
  const unit = timed ? "segundos" : useReps ? "repeticiones" : weightUnit;
  const digits = useReps ? 0 : 1;
  if (latest < middle && middle <= oldest) {
    return `Señal de fatiga: tu mejor marca de ${exercise.name} bajó respecto a la sesión anterior. Considera una descarga (deload) o revisar descanso y sueño.`;
  }
  if (latest <= middle && latest <= oldest) {
    return `Meseta en ${exercise.name}: tres sesiones sin superar tu mejor marca (${displayNumber(oldest, digits)} ${unit}). Prueba una variante más difícil, más volumen o una descarga.`;
  }
  return null;
}

export function exerciseGroupLabel(
  exercises: ExerciseTemplate[],
  exercise: ExerciseTemplate,
): string | null {
  if (!exercise.groupId || !exercise.groupType) return null;
  const groupIds = [
    ...new Set(
      exercises
        .filter((item) => item.groupType === exercise.groupType)
        .map((item) => item.groupId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const groupNumber = groupIds.indexOf(exercise.groupId) + 1;
  return `${exercise.groupType === "superset" ? "Superset" : "Circuito"} ${groupNumber}`;
}

export function parseNullable(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
