import { useState } from "react";
import {
  deleteSession,
  deleteSessionExercise,
  type AuditLogEntry,
  type ExerciseLibraryEntry,
  type Measurement,
  type PersonalRecord,
  type PerformanceRecord,
  type Routine,
  type WeeklyMuscleVolume,
  type WeeklySessionCount,
  type WorkoutSession,
} from "../database";

export type RunRef = {
  current: (action: () => Promise<void>, success?: string) => Promise<void>;
};

export function useWorkoutData({ runRef }: { runRef: RunRef }) {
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

  async function removeSession(sessionId: string) {
    await runRef.current(() => deleteSession(sessionId), "Sesión eliminada.");
  }

  async function removeSessionExercise(exerciseId: string) {
    await runRef.current(() => deleteSessionExercise(exerciseId));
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
    removeSession,
    removeSessionExercise,
  };
}
