import { useState } from "react";
import {
  createManualPerformance,
  getWeekStart,
  saveMeasurement,
  type Measurement,
} from "../database";
import {
  MEASURE_FIELDS,
  makeId,
  parseNullable,
  type ModalKind,
} from "../utils/workout";
import type { RunRef } from "./useWorkoutData";

export type UseMeasurementsAndPerformanceOptions = {
  runRef: RunRef;
  notify: (message: string) => void;
  setModal: (modal: ModalKind) => void;
};

export function useMeasurementsAndPerformance({
  runRef,
  notify,
  setModal,
}: UseMeasurementsAndPerformanceOptions) {
  const [editMeasurement, setEditMeasurement] = useState<Measurement | null>(
    null,
  );

  const [measureValues, setMeasureValues] = useState<Record<string, string>>(
    {},
  );

  const [performanceWeight, setPerformanceWeight] = useState("");

  const [performanceReps, setPerformanceReps] = useState("");

  const [performanceExercise, setPerformanceExercise] = useState("");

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
    await runRef.current(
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
    await runRef.current(async () => {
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

  return {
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
  };
}
