import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { NestableDraggableFlatList } from "react-native-draggable-flatlist";
import { Button } from "./ui";
import type { Routine, SetType, WorkoutSession, WorkoutSet } from "../database";
import { useThemeStyles } from "../hooks/useTheme";
import {
  SET_TYPE_LABELS,
  bestSet,
  displayNumber,
  exerciseGroupLabel,
  formatDate,
  parseOptionalDecimal,
  sessionDuration,
} from "../utils/workout";
import { useWorkout } from "../hooks/useWorkout";

export function SetLine({
  set,
  previousSet,
  onSave,
  onCopy,
  onDelete,
  onComplete,
  weightUnit,
  bodyweight = false,
  timed = false,
}: {
  set: WorkoutSet;
  previousSet?: WorkoutSet;
  onSave: (set: WorkoutSet) => Promise<void>;
  onCopy?: () => void;
  onDelete?: () => void;
  onComplete?: (set: WorkoutSet) => void;
  weightUnit: string;
  bodyweight?: boolean;
  timed?: boolean;
}) {
  const { styles } = useThemeStyles();
  const [weight, setWeight] = useState(
    set.weight === null ? "" : String(set.weight),
  );
  const [reps, setReps] = useState(set.reps === null ? "" : String(set.reps));
  const [rir, setRir] = useState(set.rir === null ? "" : String(set.rir));
  const [rest, setRest] = useState(String(set.restSeconds));
  const [setType, setSetType] = useState<SetType>(set.type);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updatedSet = useCallback(
    () => ({
      ...set,
      type: setType,
      weight: bodyweight ? null : parseOptionalDecimal(weight),
      reps: reps.trim() === "" ? null : Number(reps),
      rir: parseOptionalDecimal(rir),
      restSeconds: Math.max(0, Number(rest) || 0),
    }),
    [set, setType, weight, reps, rir, rest, bodyweight],
  );
  const reportSaveError = (caught: unknown) => {
    Alert.alert(
      "No se pudo guardar la serie",
      caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
    );
  };
  const save = () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    void onSave(updatedSet()).catch(reportSaveError);
  };
  const chooseType = (next: SetType) => {
    if (next === setType) return;
    setSetType(next);
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    void onSave({ ...updatedSet(), type: next }).catch(reportSaveError);
  };
  const adjustWeight = (direction: -1 | 1) => {
    const current = Number(weight.replace(",", "."));
    const next = Math.max(
      0,
      (Number.isFinite(current) ? current : 0) +
        direction * (weightUnit === "kg" ? 1.25 : 2.5),
    );
    setWeight(String(Number(next.toFixed(2))));
  };
  const adjustReps = (direction: -1 | 1) => {
    const current = Number(reps);
    setReps(
      String(Math.max(0, (Number.isFinite(current) ? current : 0) + direction)),
    );
  };
  useEffect(() => {
    const unchanged =
      weight === (set.weight === null ? "" : String(set.weight)) &&
      reps === (set.reps === null ? "" : String(set.reps)) &&
      rir === (set.rir === null ? "" : String(set.rir)) &&
      rest === String(set.restSeconds);
    if (unchanged) return;
    autoSaveTimer.current = setTimeout(() => {
      void onSave(updatedSet()).catch(reportSaveError);
    }, 450);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [
    weight,
    reps,
    rir,
    rest,
    set.id,
    set.weight,
    set.reps,
    set.rir,
    set.restSeconds,
    onSave,
    updatedSet,
  ]);
  return (
    <View style={styles.setEntry}>
      <View style={styles.setEntryHeader}>
        <View
          style={[
            styles.setBadge,
            setType === "warmup" && styles.setBadgeWarmup,
            setType === "dropset" && styles.setBadgeDrop,
          ]}>
          <Text style={styles.setBadgeText}>{set.setNumber}</Text>
        </View>
        <Text style={styles.setEntryTitle}>
          Serie {set.setNumber}
          {setType === "warmup" ? (
            <Text style={styles.setTypeLabelWarmup}>
              {` · ${SET_TYPE_LABELS.warmup}`}
            </Text>
          ) : null}
          {setType === "dropset" ? (
            <Text style={styles.setTypeLabelDrop}>
              {` · ${SET_TYPE_LABELS.dropset}`}
            </Text>
          ) : null}
        </Text>
        {previousSet && onCopy ? (
          <Pressable
            accessibilityRole="button"
            onPress={onCopy}
            style={styles.copySetButton}>
            <Text style={styles.copySetText}>Copiar anterior</Text>
          </Pressable>
        ) : null}
        {onDelete ? (
          <Pressable
            accessibilityLabel={`Eliminar serie ${set.setNumber}`}
            onPress={onDelete}
            style={styles.removeSetButton}>
            <Text style={styles.removeSetText}>×</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.setTypeRow}>
        {(["normal", "warmup", "dropset"] as SetType[]).map((value) => {
          const selected = setType === value;
          const label = SET_TYPE_LABELS[value];
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Marcar serie ${set.setNumber} como ${label}`}
              onPress={() => chooseType(value)}
              style={[
                styles.setTypeChip,
                selected &&
                  (value === "warmup"
                    ? styles.setTypeChipWarmup
                    : value === "dropset"
                      ? styles.setTypeChipDrop
                      : styles.setTypeChipNormal),
              ]}>
              <Text
                style={[
                  styles.setTypeChipText,
                  selected &&
                    (value === "warmup"
                      ? styles.setTypeChipTextWarmup
                      : value === "dropset"
                        ? styles.setTypeChipTextDrop
                        : styles.setTypeChipTextNormal),
                ]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.setFields}>
        <View style={styles.setPrimaryFields}>
          {bodyweight ? null : (
            <View style={styles.setStepperField}>
              <Text style={styles.setFieldLabel}>
                {weightUnit.toLocaleUpperCase("es")}
              </Text>
              <View style={styles.setStepperControl}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Restar ${weightUnit === "kg" ? "1,25 kg" : "2,5 lb"} a la serie ${set.setNumber}`}
                  hitSlop={4}
                  onPress={() => adjustWeight(-1)}
                  style={styles.setAdjustmentButton}>
                  <Text style={styles.setAdjustmentText}>-</Text>
                </Pressable>
                <TextInput
                  accessibilityLabel={`Peso de la serie ${set.setNumber}`}
                  value={weight}
                  onChangeText={setWeight}
                  onBlur={save}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  style={styles.setInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Sumar ${weightUnit === "kg" ? "1,25 kg" : "2,5 lb"} a la serie ${set.setNumber}`}
                  hitSlop={4}
                  onPress={() => adjustWeight(1)}
                  style={styles.setAdjustmentButton}>
                  <Text style={styles.setAdjustmentText}>+</Text>
                </Pressable>
              </View>
            </View>
          )}
          <View style={styles.setStepperField}>
            <Text style={styles.setFieldLabel}>{timed ? "SEG" : "REPS"}</Text>
            <View style={styles.setStepperControl}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Restar ${timed ? "un segundo" : "una repetición"} a la serie ${set.setNumber}`}
                hitSlop={4}
                onPress={() => adjustReps(-1)}
                style={styles.setAdjustmentButton}>
                <Text style={styles.setAdjustmentText}>-</Text>
              </Pressable>
              <TextInput
                accessibilityLabel={`${timed ? "Segundos" : "Repeticiones"} de la serie ${set.setNumber}`}
                value={reps}
                onChangeText={setReps}
                onBlur={save}
                keyboardType="number-pad"
                placeholder="0"
                style={styles.setInput}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sumar ${timed ? "un segundo" : "una repetición"} a la serie ${set.setNumber}`}
                hitSlop={4}
                onPress={() => adjustReps(1)}
                style={styles.setAdjustmentButton}>
                <Text style={styles.setAdjustmentText}>+</Text>
              </Pressable>
            </View>
          </View>
          {onComplete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Guardar serie ${set.setNumber} e iniciar descanso`}
              style={styles.checkButton}
              onPress={() => {
                const updated = updatedSet();
                void onSave(updated)
                  .then(() => {
                    void Haptics.selectionAsync().catch((caught: unknown) =>
                      console.warn(
                        "No se pudo emitir la respuesta háptica.",
                        caught,
                      ),
                    );
                    onComplete?.(updated);
                  })
                  .catch(reportSaveError);
              }}>
              <Text style={styles.checkText}>✓</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.setSecondaryFields}>
          <View style={styles.setField}>
            <Text style={styles.setFieldLabel}>RIR</Text>
            <TextInput
              accessibilityLabel={`RIR de la serie ${set.setNumber}`}
              value={rir}
              onChangeText={setRir}
              onBlur={save}
              keyboardType="decimal-pad"
              placeholder="-"
              style={styles.setInput}
            />
          </View>
          <View style={styles.setField}>
            <Text style={styles.setFieldLabel}>DESCANSO · SEG</Text>
            <TextInput
              accessibilityLabel={`Descanso de la serie ${set.setNumber} en segundos`}
              value={rest}
              onChangeText={setRest}
              onBlur={save}
              keyboardType="number-pad"
              style={styles.setInput}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export function SessionCard({
  session,
  onOpen,
  onEdit,
  onDelete,
}: {
  session: WorkoutSession;
  onOpen: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { styles } = useThemeStyles();
  const best = session.exercises
    .map((exercise) => {
      const topSet = bestSet(exercise.sets);
      if (topSet)
        return `${exercise.name} · ${displayNumber(topSet.weight)} × ${topSet.reps}`;
      const maxReps = exercise.sets.reduce<number | null>(
        (max, set) => (set.reps === null ? max : Math.max(max ?? 0, set.reps)),
        null,
      );
      return maxReps === null
        ? exercise.name
        : `${exercise.name} · ${maxReps} reps`;
    })
    .join(" · ");
  const context = [
    session.energyRating === null ? null : `Energía ${session.energyRating}/5`,
    session.sleepHours === null
      ? null
      : `${displayNumber(session.sleepHours)} h sueño`,
    session.waterMl === null ? null : `${session.waterMl} ml agua`,
    session.supplements ? `Suplementos: ${session.supplements}` : null,
    session.discomfortNotes ? "Molestias anotadas" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable onPress={onOpen} style={styles.sessionCard}>
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.exerciseName}>{session.name}</Text>
          <Text style={styles.metaText}>
            #{session.sessionNumber} · {formatDate(session.date)} ·{" "}
            {sessionDuration(session)} ·{" "}
            {session.exercises.reduce(
              (sum, exercise) => sum + exercise.sets.length,
              0,
            )}{" "}
            series
          </Text>
        </View>
        {onEdit ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar ${session.name}`}
            onPress={(event) => {
              event.stopPropagation();
              onEdit();
            }}>
            <Text style={styles.actionText}>Editar</Text>
          </Pressable>
        ) : null}
        {onDelete ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onDelete();
            }}>
            <Text style={styles.removeSetText}>×</Text>
          </Pressable>
        ) : null}
      </View>
      {best ? <Text style={styles.sessionSummary}>{best}</Text> : null}
      {context ? (
        <Text numberOfLines={2} style={styles.sessionContext}>
          {context}
        </Text>
      ) : null}
      {session.conclusions ? (
        <Text style={styles.sessionNotes}>“{session.conclusions}”</Text>
      ) : null}
    </Pressable>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  const { styles } = useThemeStyles();
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>＋</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.bodyText}>{text}</Text>
    </View>
  );
}

export function RoutineExerciseList({ routine }: { routine: Routine }) {
  const { styles } = useThemeStyles();
  const {
    saveRoutineOrder,
    openExercise,
    clearExerciseGrouping,
    openExerciseGrouping,
  } = useWorkout();

  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.fieldLabel}>Ejercicios de la rutina</Text>
      {routine.exercises.length ? (
        <NestableDraggableFlatList
          data={routine.exercises}
          keyExtractor={(exercise) => exercise.id}
          scrollEnabled={false}
          activationDistance={5}
          onDragEnd={({ data }) =>
            void saveRoutineOrder({ ...routine, exercises: data })
          }
          renderItem={({ item: exercise, drag, isActive }) => {
            const groupId = exercise.groupId;
            return (
              <View
                style={[
                  styles.exerciseSummary,
                  isActive && styles.draggingExercise,
                ]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mantén para reordenar ${exercise.name}`}
                  onLongPress={drag}
                  delayLongPress={180}
                  style={styles.dragHandle}>
                  <Text style={styles.dragHandleText}>≡</Text>
                </Pressable>
                <Pressable
                  style={styles.exerciseSummaryMain}
                  onPress={() => openExercise(routine.id, exercise)}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.metaText}>
                    {exercise.targetSets} × {exercise.minReps}–
                    {exercise.maxReps} · RIR {exercise.targetRir} ·{" "}
                    {exercise.restSeconds}s
                  </Text>
                  {exercise.groupType ? (
                    <Text style={styles.groupBadgeText}>
                      {exerciseGroupLabel(
                        routine.exercises,
                        exercise,
                      )?.toLocaleUpperCase("es")}
                    </Text>
                  ) : null}
                </Pressable>
                {groupId ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Quitar ejercicio del grupo"
                    onPress={() => void clearExerciseGrouping(routine, groupId)}
                    style={styles.groupRemoveButton}>
                    <Text style={styles.groupRemoveText}>×</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${exercise.name}`}
                  onPress={() => openExercise(routine.id, exercise)}>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              </View>
            );
          }}
        />
      ) : (
        <Text style={styles.emptyRoutineText}>
          Añade ejercicios y mantenlos presionados para cambiar su orden.
        </Text>
      )}
      <View style={styles.buttonRow}>
        <Button
          title="+ Ejercicio"
          variant="secondary"
          small
          onPress={() => openExercise(routine.id)}
        />
        <Button
          title="Superset / circuito"
          variant="secondary"
          small
          onPress={() => openExerciseGrouping(routine)}
          disabled={routine.exercises.length < 2}
        />
      </View>
    </View>
  );
}
