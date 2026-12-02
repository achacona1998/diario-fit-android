import { Card, Field, Button } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import {
  ENERGY_LEVELS,
  findPreviousExercise,
  formatDate,
  weekdayName,
  displayNumber,
  formatDuration,
  bestSet,
  exerciseGroupLabel,
} from "../../utils/workout";
import { SetLine, EmptyState } from "../../components/WorkoutParts";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

export default function WorkoutScreen() {
  const { routines, sessions, active, setModal, setLibraryExerciseId, setExerciseName, setTargetSets, setMinReps, setMaxReps, setTargetRir, setRestSeconds, conclusion, setConclusion, energyRating, setEnergyRating, sleepHoursInput, setSleepHoursInput, waterMlInput, setWaterMlInput, discomfortInput, setDiscomfortInput, supplementsInput, setSupplementsInput, sessionContextExpanded, setSessionContextExpanded, sessionContextError, weightUnit, todayRoutine, openRoutine, startWorkout, saveSet, removeSetWithUndo, copyPreviousSet, completeSet, completeWorkout, addSet, navigateTo, removeSessionExercise, saveSessionNotes, presentationMode } = useWorkout();
  const { COLORS: currentColors, styles } = useThemeStyles();
  function renderHeader(title: string, subtitle: string) { return <ScreenHeader title={title} subtitle={subtitle} />; }
  return <ScreenContainer>{renderWorkout()}</ScreenContainer>;

function renderWorkout() {
    if (!active) {
      return (
        <>
          {renderHeader(
            "Entrenar",
            "La rutina de hoy se precarga con tu historial.",
          )}
          <Card style={styles.todayCard}>
            <Text style={[styles.cardKicker, styles.todayCardKicker]}>
              {weekdayName(new Date().getDay()).toLocaleUpperCase("es")}
            </Text>
            <Text style={[styles.cardTitle, styles.todayCardTitle]}>
              {todayRoutine?.name || "No hay rutina para hoy"}
            </Text>
            <Text style={[styles.bodyText, styles.todayCardBody]}>
              {todayRoutine
                ? `${todayRoutine.exercises.length} ejercicios listos para empezar.`
                : "Puedes comenzar una sesión libre o configurar tu plan semanal."}
            </Text>
            <Button
              title={
                todayRoutine ? "Iniciar rutina de hoy →" : "Sesión libre →"
              }
              onPress={() => void startWorkout(todayRoutine)}
            />
          </Card>
          {routines.length === 0 && !presentationMode ? (
            <Button
              title="Crear rutina"
              variant="secondary"
              onPress={() => {
                navigateTo("Rutinas");
                openRoutine();
              }}
            />
          ) : null}
        </>
      );
    }
    const exerciseCount = active.exercises.length;
    const contextSummary =
      [
        energyRating === null ? null : `Energía ${energyRating}/5`,
        sleepHoursInput.trim() ? `${sleepHoursInput} h de sueño` : null,
        waterMlInput.trim() ? `${waterMlInput} ml de agua` : null,
        supplementsInput.trim() ? "Suplementos anotados" : null,
      ]
        .filter(Boolean)
        .join(" · ") || "Añade sueño, agua, suplementos y cómo te sientes.";
    return (
      <>
        {renderHeader(
          active.name,
          `Sesión n.º ${active.sessionNumber} · ${formatDate(active.date)}`,
        )}
        <View style={styles.workoutTop}>
          <Text style={styles.workoutTopTitle}>
            Bloque {active.block} · Meso {active.mesocycle} · Micro{" "}
            {active.microcycle}
          </Text>
          <Text style={styles.workoutTopSub}>
            {active.trainingOf || "Entrenamiento"} · Día {active.dayNumber}
          </Text>
        </View>
        <Card style={styles.contextCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: sessionContextExpanded }}
            onPress={() => setSessionContextExpanded((expanded) => !expanded)}
            style={styles.contextToggle}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Energía, sueño, agua y suplementos
              </Text>
              <Text style={styles.metaText}>{contextSummary}</Text>
              <Text style={styles.contextDuration}>
                Duración · {formatDuration(active.startedAt, active.endedAt)}
              </Text>
            </View>
            <Text style={styles.chevron}>
              {sessionContextExpanded ? "⌃" : "⌄"}
            </Text>
          </Pressable>
          {sessionContextExpanded ? (
            <>
              <Text style={[styles.fieldLabel, styles.contextFieldLabel]}>
                Energía al entrenar · opcional
              </Text>
              <View style={styles.energyOptions}>
                {ENERGY_LEVELS.map((label, index) => {
                  const rating = index + 1;
                  const selected = energyRating === rating;
                  return (
                    <Pressable
                      key={rating}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${rating} de 5, ${label}`}
                      onPress={() => setEnergyRating(rating)}
                      style={[
                        styles.energyOption,
                        selected && styles.energyOptionSelected,
                      ]}>
                      <Text
                        style={[
                          styles.energyNumber,
                          selected && styles.energySelectedText,
                        ]}>
                        {rating}
                      </Text>
                      <Text
                        style={[
                          styles.energyLabel,
                          selected && styles.energySelectedText,
                        ]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.formRow}>
                <Field
                  label="Sueño previo"
                  value={sleepHoursInput}
                  onChangeText={setSleepHoursInput}
                  keyboardType="decimal-pad"
                  placeholder="7,5"
                  suffix="h"
                />
                <Field
                  label="Agua tomada"
                  value={waterMlInput}
                  onChangeText={setWaterMlInput}
                  keyboardType="numeric"
                  placeholder="750"
                  suffix="ml"
                />
              </View>
              <Field
                label="Molestias o dolor · opcional"
                value={discomfortInput}
                onChangeText={setDiscomfortInput}
                placeholder="Zona, intensidad o notas"
                multiline
              />
              <Field
                label="Suplementos · nombre y dosis"
                value={supplementsInput}
                onChangeText={setSupplementsInput}
                placeholder="Creatina 5 g, proteína 25 g…"
                multiline
              />
              <Text style={styles.contextSaveHint}>
                El contexto se guarda automáticamente en este dispositivo.
              </Text>
              {sessionContextError ? (
                <Text style={styles.errorText}>{sessionContextError}</Text>
              ) : null}
            </>
          ) : null}
        </Card>
        {exerciseCount > 0 ? null : (
          <EmptyState
            title="Sesión libre"
            text="Añade un ejercicio para comenzar a registrar."
          />
        )}
        {active.exercises.map((exercise, exerciseIndex) => {
          const previous = findPreviousExercise(exercise, sessions);
          const previousExercise = previous?.exercise;
          const previousSets =
            previousExercise?.sets.filter(
              (set) => set.weight !== null && set.reps !== null,
            ) || [];
          const previousDate = previous?.session.date;
          const previousTargetSets = previousSets.slice(0, exercise.targetSets);
          const previousBest = bestSet(previousSets);
          const enoughSets = previousTargetSets.length >= exercise.targetSets;
          const allRirRecorded =
            enoughSets && previousTargetSets.every((set) => set.rir !== null);
          const allAtRepMaximum =
            enoughSets &&
            previousTargetSets.every(
              (set) =>
                set.reps !== null &&
                set.reps >= exercise.maxReps,
            );
          const allAboveRirTarget =
            enoughSets &&
            previousTargetSets.every(
              (set) =>
                set.rir !== null && set.rir > exercise.targetRir,
            );
          const allAtTopOfRange = allAtRepMaximum && allAboveRirTarget;
          const belowRirTarget = previousTargetSets.some(
            (set) => set.rir !== null && set.rir < exercise.targetRir,
          );
          const equipment = (exercise.equipment || "").trim();
          const bodyweightExercise =
            /^(peso corporal|peso propio|bodyweight)\b/i.test(equipment) ||
            /\b(peso corporal|peso propio|bodyweight)\b/i.test(
              exercise.name,
            );
          const previousBestWeight = previousBest?.weight;
          const suggestedWeight =
            typeof previousBestWeight === "number" &&
            previousBestWeight > 0 &&
            !bodyweightExercise
              ? previousBestWeight + (weightUnit === "kg" ? 1.25 : 2.5)
              : null;
          const suggestion =
            previousSets.length === 0
              ? "Sin historial previo. Registra una carga inicial; la app no cambiará el peso automáticamente."
              : allAtTopOfRange && suggestedWeight !== null
                ? `Propuesta: ${displayNumber(suggestedWeight, 2)} ${weightUnit}. Motivo: completaste ${exercise.targetSets}/${exercise.targetSets} series en ${exercise.maxReps} reps o más y con RIR superior a ${exercise.targetRir}.`
                : !enoughSets
                  ? `Propuesta: mantén ${displayNumber(previousBest?.weight)} ${weightUnit}. Motivo: solo hay ${previousTargetSets.length}/${exercise.targetSets} series completas para comparar.`
                  : belowRirTarget
                    ? `Propuesta: mantén ${displayNumber(previousBest?.weight)} ${weightUnit} y prioriza técnica y recuperación. Motivo: alguna serie quedó por debajo del RIR objetivo (${exercise.targetRir}).`
                    : !allRirRecorded
                      ? `Propuesta: mantén ${displayNumber(previousBest?.weight)} ${weightUnit}. Motivo: falta registrar el RIR de alguna serie; completa ese dato para valorar una subida.`
                      : allAtTopOfRange
                        ? "Llegaste al máximo del rango, pero no se propone subir una carga nula o de peso corporal. Progresa con repeticiones o dificultad."
                        : allAtRepMaximum
                          ? `Alcanzaste ${exercise.maxReps} reps, pero el RIR no superó el objetivo (${exercise.targetRir}); mantén la carga.`
                          : `Propuesta: mantén ${displayNumber(previousBest?.weight)} ${weightUnit} e intenta acercarte a ${exercise.maxReps} reps por serie manteniendo el RIR objetivo (${exercise.targetRir}).`;
          return (
            <Card key={exercise.id} style={styles.exerciseCard}>
              <View style={styles.cardTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exerciseFocusTitle}>{exercise.name}</Text>
                  <Text style={styles.metaText}>
                    {exercise.targetSets} series · {exercise.minReps}–
                    {exercise.maxReps} reps · RIR {exercise.targetRir}
                  </Text>
                  <Text style={styles.metaText}>
                    {exercise.muscleGroup || "Sin clasificar"} ·{" "}
                    {exercise.equipment || "Equipo no especificado"}
                  </Text>
                  {exercise.instructions ? (
                    <Text style={styles.libraryDescription}>
                      {exercise.instructions}
                    </Text>
                  ) : null}
                  {exercise.groupType ? (
                    <Text style={styles.groupBadgeText}>
                      {exerciseGroupLabel(
                        active.exercises,
                        exercise,
                      )?.toLocaleUpperCase("es")}{" "}
                      ·{" "}
                      {exercise.groupType === "superset"
                        ? "alternar"
                        : "rondas"}
                    </Text>
                  ) : null}
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </View>
                {!presentationMode ? (
                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        "Quitar ejercicio",
                        "Las sesiones históricas no cambiarán.",
                        [
                          { text: "Cancelar", style: "cancel" },
                          {
                            text: "Quitar",
                            style: "destructive",
                            onPress: () =>
                              void removeSessionExercise(exercise.id),
                          },
                        ],
                      )
                    }>
                    <Text style={styles.removeSetText}>×</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.previousSession}>
                <Text style={styles.previousSessionTitle}>
                  {previousExercise
                    ? `ÚLTIMA VEZ${previousDate ? ` · ${formatDate(previousDate)}` : ""}`
                    : "PRIMER REGISTRO"}
                </Text>
                {previousSets.length ? (
                  <Text style={styles.previousSessionValues}>
                    {previousSets
                      .map(
                        (set, index) =>
                          `${index + 1}: ${displayNumber(set.weight)} ${weightUnit} × ${set.reps} · RIR ${displayNumber(set.rir)}`,
                      )
                      .join("   ")}
                  </Text>
                ) : (
                  <Text style={styles.metaText}>
                    Las series de referencia aparecerán aquí.
                  </Text>
                )}
              </View>
              {exercise.sets.map((set, setIndex) => (
                <SetLine
                  key={set.id}
                  set={set}
                  previousSet={
                    setIndex > 0 ? exercise.sets[setIndex - 1] : undefined
                  }
                  onCopy={
                    setIndex > 0
                      ? () =>
                          void copyPreviousSet(set, exercise.sets[setIndex - 1])
                      : undefined
                  }
                  weightUnit={weightUnit}
                  onSave={saveSet}
                  onComplete={(updated) => void completeSet(updated)}
                  onDelete={
                    presentationMode
                      ? undefined
                      : () => void removeSetWithUndo(set, exercise.id)
                  }
                />
              ))}
              <Button
                title="+ Añadir serie"
                variant="secondary"
                onPress={() => void addSet(exercise)}
              />
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Notas del ejercicio</Text>
                <TextInput
                  defaultValue={exercise.notes}
                  placeholder="Técnica, sensaciones..."
                  placeholderTextColor={currentColors.placeholder}
                  onEndEditing={(event) =>
                    void saveSessionNotes(
                      active.id,
                      exercise.id,
                      event.nativeEvent.text,
                    ).catch((caught: unknown) =>
                      Alert.alert(
                        "Error al guardar",
                        caught instanceof Error
                          ? caught.message
                          : "No se pudieron guardar las notas.",
                      ),
                    )
                  }
                  multiline
                  style={[styles.input, styles.textArea]}
                />
              </View>
            </Card>
          );
        })}
        <Button
          title="+ Añadir ejercicio extra"
          variant="secondary"
          onPress={() => {
            setExerciseName("");
            setLibraryExerciseId(null);
            setTargetSets("3");
            setMinReps("8");
            setMaxReps("12");
            setTargetRir("2");
            setRestSeconds("90");
            setModal("freeExercise");
          }}
        />
        <Field
          label="Conclusiones de la sesión"
          value={conclusion || active.conclusions}
          onChangeText={setConclusion}
          onBlur={() =>
            void saveSessionNotes(
              active.id,
              "",
              conclusion || active.conclusions,
            ).catch((caught: unknown) =>
              Alert.alert(
                "Error al guardar",
                caught instanceof Error
                  ? caught.message
                  : "No se pudieron guardar las notas.",
              ),
            )
          }
          placeholder="Sensaciones y próximo paso..."
          multiline
        />
        <Button
          title="Finalizar sesión ✓"
          onPress={() => void completeWorkout()}
        />
      </>
    );
  }
}
