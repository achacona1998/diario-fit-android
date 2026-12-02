import { useContext } from "react";
import { WorkoutContext } from "../context/WorkoutContext";

export function useWorkout() {
  const context = useContext(WorkoutContext);
  if (!context) {
    throw new Error("useWorkout debe usarse dentro de WorkoutProvider.");
  }
  return context;
}
