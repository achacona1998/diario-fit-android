import type {
  ExerciseTemplate,
  Measurement,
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

export type ProgressMetric = "weight" | "reps" | "volume";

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

export function displayNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value)))
    return "—";
  return new Intl.NumberFormat("es", { maximumFractionDigits: digits }).format(
    Number(value),
  );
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

export function formatDuration(startedAt: string, endedAt: string | null): string {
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
    .filter((set) => set.weight !== null && set.reps !== null)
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
