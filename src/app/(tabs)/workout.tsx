import { Card, Field, Button } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSegments } from "expo-router";
import { useRef } from "react";
import type { ComponentRef } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  ENERGY_LEVELS,
  buildProgressionSuggestion,
  buildStagnationHint,
  findPreviousExercise,
  formatDate,
  parseOptionalDecimal,
  weekdayName,
  displayNumber,
  formatDuration,
  exerciseGroupLabel,
  isBodyweightExercise,
  isTimedExercise,
} from "../../utils/workout";
import { SetLine, EmptyState } from "../../components/WorkoutParts";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

function ActiveWorkoutKeepAwake() {
  useKeepAwake();
  return null;
}

export default function WorkoutScreen() {
  const isFocused = useSegments().at(-1) === "workout";
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const exercisePositions = useRef<Record<string, number>>({});
  const {
    routines,
    sessions,
    exerciseLibrary,
    active,
    setModal,
    setLibraryExerciseId,
    setExerciseName,
    setTargetSets,
    setMinReps,
    setMaxReps,
    setTargetRir,
    setRestSeconds,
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
    weightUnit,
    todayRoutine,
    openRoutine,
    startWorkout,
    saveSet,
    removeSetWithUndo,
    copyPreviousSet,
    completeSet,
    completeWorkout,
    addSet,
    navigateTo,
    removeSessionExercise,
    saveSessionNotes,
    presentationMode,
  } = useWorkout();
  const { COLORS: currentColors, styles } = useThemeStyles();
  function renderHeader(title: string, subtitle: string) {
    return <ScreenHeader title={title} subtitle={subtitle} />;
  }
  return (
    <ScreenContainer scrollRef={scrollRef}>
      {renderWorkout()}
      {active && isFocused ? <ActiveWorkoutKeepAwake /> : null}
    </ScreenContainer>
  );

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
        {active.exercises.map((exercise) => {
          const groupMembers = active.exercises.filter(
            (item) =>
              exercise.groupId &&
              exercise.groupType &&
              item.groupId === exercise.groupId &&
              item.groupType === exercise.groupType,
          );
          const groupMemberIndex = groupMembers.findIndex(
            (item) => item.id === exercise.id,
          );
          const nextGroupExercise =
            groupMembers.length > 1
              ? groupMembers[(groupMemberIndex + 1) % groupMembers.length]
              : null;
          const previous = findPreviousExercise(exercise, sessions);
          const previousExercise = previous?.exercise;
          const libraryEntry = exercise.libraryExerciseId
            ? exerciseLibrary.find(
                (entry) => entry.id === exercise.libraryExerciseId,
              )
            : undefined;
          const bodyweight = isBodyweightExercise({
            name: exercise.name,
            equipment: exercise.equipment,
            isBodyweight: libraryEntry?.isBodyweight,
          });
          const timed = isTimedExercise(exercise);
          const previousSets =
            previousExercise?.sets.filter(
              (set) => set.reps !== null && (bodyweight || set.weight !== null),
            ) || [];
          const previousDate = previous?.session.date;
          const suggestion = buildProgressionSuggestion({
            exercise,
            sessions,
            weightUnit,
            energyRating,
            sleepHours: parseOptionalDecimal(sleepHoursInput),
          });
          const stagnation = buildStagnationHint({
            exercise,
            sessions,
            weightUnit,
          });
          return (
            <View
              key={exercise.id}
              onLayout={(event) => {
                exercisePositions.current[exercise.id] =
                  event.nativeEvent.layout.y;
              }}>
              <Card style={styles.exerciseCard}>
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseFocusTitle}>
                      {exercise.name}
                    </Text>
                    <Text style={styles.metaText}>
                      {exercise.targetSets} series · {exercise.minReps}–
                      {exercise.maxReps} {timed ? "seg" : "reps"} · RIR{" "}
                      {exercise.targetRir}
                    </Text>
                    <Text style={styles.metaText}>
                      {exercise.muscleGroup || "Sin clasificar"} ·{" "}
                      {exercise.equipment || "Equipo no especificado"}
                    </Text>
                    {bodyweight || timed ? (
                      <View style={styles.modeBadge}>
                        <Text style={styles.modeBadgeText}>
                          {[
                            timed ? "POR TIEMPO" : null,
                            bodyweight ? "PESO CORPORAL" : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>
                    ) : null}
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
                    {nextGroupExercise ? (
                      <Button
                        small
                        variant="secondary"
                        title={`Ir a ${nextGroupExercise.name}`}
                        onPress={() =>
                          scrollRef.current?.scrollTo({
                            y:
                              exercisePositions.current[nextGroupExercise.id] ||
                              0,
                            animated: true,
                          })
                        }
                      />
                    ) : null}
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                    {stagnation ? (
                      <Text style={styles.stagnationText}>{stagnation}</Text>
                    ) : null}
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
                            `${index + 1}: ${
                              set.weight === null
                                ? ""
                                : `${displayNumber(set.weight)} ${weightUnit} × `
                            }${set.reps} ${timed ? "seg" : "reps"} · RIR ${displayNumber(set.rir)}`,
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
                            void copyPreviousSet(
                              set,
                              exercise.sets[setIndex - 1],
                            )
                        : undefined
                    }
                    weightUnit={weightUnit}
                    bodyweight={bodyweight}
                    timed={timed}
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
            </View>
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
