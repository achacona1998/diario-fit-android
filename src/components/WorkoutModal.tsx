import { Card, Field, Button } from "./ui";
import { useThemeStyles } from "../hooks/useTheme";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NestableScrollContainer } from "react-native-draggable-flatlist";
import {
  WEEKDAYS,
  MEASURE_FIELDS,
  isBodyweightExercise,
} from "../utils/workout";
import { EmptyState, RoutineExerciseList } from "./WorkoutParts";
import { useWorkout } from "../hooks/useWorkout";

export default function WorkoutModal() {
  const {
    routines,
    exerciseLibrary,
    modal,
    setModal,
    routineSaving,
    editingRoutineId,
    editingExerciseId,
    libraryExerciseId,
    libraryRoutineId,
    libraryUseForSession,
    librarySearch,
    setLibrarySearch,
    libraryMuscleFilter,
    setLibraryMuscleFilter,
    libraryFormOpen,
    setLibraryFormOpen,
    libraryEditingId,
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
    groupSelectedIds,
    setGroupSelectedIds,
    groupType,
    setGroupType,
    editMeasurement,
    selectedDays,
    setSelectedDays,
    routineName,
    setRoutineName,
    routineNotes,
    setRoutineNotes,
    exerciseName,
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
    weightUnit,
    changeExerciseName,
    openExerciseLibrary,
    closeExerciseLibrary,
    openLibraryForm,
    selectLibraryEntry,
    persistLibraryEntry,
    persistRoutine,
    persistExercise,
    persistExerciseGrouping,
    persistMeasurement,
    persistPerformance,
    addFreeExercise,
  } = useWorkout();
  const { COLORS: currentColors, styles } = useThemeStyles();
  return renderModal();

  function renderModal() {
    const isVisible = modal !== null;
    const editingRoutine = editingRoutineId
      ? routines.find((routine) => routine.id === editingRoutineId)
      : undefined;
    let title = "",
      content: React.ReactNode = null,
      saveLabel = "Guardar",
      saveDisabled = false,
      onSave = () => {};
    if (modal === "routine") {
      title = editingRoutineId ? "Editar rutina" : "Nueva rutina";
      saveLabel = routineSaving ? "Guardando..." : "Guardar";
      saveDisabled = routineSaving;
      onSave = () => void persistRoutine();
      content = (
        <>
          <Field
            label="Nombre"
            value={routineName}
            onChangeText={setRoutineName}
            placeholder="Ej. Empuje A"
          />
          <Field
            label="Notas (opcional)"
            value={routineNotes}
            onChangeText={setRoutineNotes}
            multiline
          />
          <Text style={styles.fieldLabel}>Días asignados</Text>
          <View style={styles.dayChips}>
            {WEEKDAYS.map((day) => {
              const checked = selectedDays.includes(day.index);
              return (
                <Pressable
                  key={day.index}
                  onPress={() =>
                    setSelectedDays((current) =>
                      checked
                        ? current.filter((value) => value !== day.index)
                        : [...current, day.index],
                    )
                  }
                  style={[styles.dayChip, checked && styles.dayChipSelected]}>
                  <Text
                    style={[
                      styles.dayChipText,
                      checked && styles.dayChipTextSelected,
                    ]}>
                    {day.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.helperText}>
            Una rutina por día. Si asignas el mismo día, se reasignará a esta
            plantilla.
          </Text>
          {editingRoutine ? (
            <RoutineExerciseList routine={editingRoutine} />
          ) : null}
        </>
      );
    } else if (modal === "exercise" || modal === "freeExercise") {
      title =
        modal === "freeExercise"
          ? "Ejercicio extra"
          : editingExerciseId
            ? "Editar ejercicio"
            : "Añadir ejercicio";
      onSave = () =>
        void (modal === "freeExercise" ? addFreeExercise() : persistExercise());
      const selectedLibraryEntry = libraryExerciseId
        ? exerciseLibrary.find((entry) => entry.id === libraryExerciseId)
        : undefined;
      const isBodyweight = isBodyweightExercise({
        name: exerciseName,
        equipment: selectedLibraryEntry?.equipment ?? null,
        isBodyweight: selectedLibraryEntry?.isBodyweight,
      });
      content = (
        <>
          <Field
            label="Nombre del ejercicio"
            value={exerciseName}
            onChangeText={changeExerciseName}
            placeholder="Ej. Press banca"
          />
          <Button
            title={
              libraryExerciseId
                ? "Cambiar ejercicio de biblioteca"
                : "Elegir de biblioteca"
            }
            variant="secondary"
            small
            onPress={() =>
              openExerciseLibrary(
                modal === "exercise" ? editingRoutineId : null,
                modal === "freeExercise",
              )
            }
          />
          {libraryExerciseId ? (
            <Text style={styles.helperText}>
              {exerciseLibrary.find((entry) => entry.id === libraryExerciseId)
                ?.muscleGroup || "Grupo muscular"}{" "}
              · registrado en la biblioteca
            </Text>
          ) : null}
          <View style={styles.formRow}>
            <Field
              label="Series"
              value={targetSets}
              onChangeText={setTargetSets}
              keyboardType="numeric"
            />
            <Field
              label="RIR objetivo"
              value={targetRir}
              onChangeText={setTargetRir}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.formRow}>
            <Field
              label="Reps mínimas"
              value={minReps}
              onChangeText={setMinReps}
              keyboardType="numeric"
            />
            <Field
              label="Reps máximas"
              value={maxReps}
              onChangeText={setMaxReps}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.formRow}>
            {isBodyweight ? null : (
              <Field
                label="Peso sugerido (opc.)"
                value={targetWeight}
                onChangeText={setTargetWeight}
                keyboardType="decimal-pad"
              />
            )}
            <Field
              label="Descanso"
              value={restSeconds}
              onChangeText={setRestSeconds}
              keyboardType="numeric"
              suffix="segundos"
            />
          </View>
        </>
      );
    } else if (modal === "measure") {
      title = editMeasurement ? "Editar medición" : "Medidas de esta semana";
      onSave = () => void persistMeasurement();
      content = (
        <>
          <Text style={styles.helperText}>
            Una medición semanal. Si ya hay una, esta acción la actualizará.
          </Text>
          {MEASURE_FIELDS.map(({ key, label, unit }) => (
            <Field
              key={String(key)}
              label={label}
              value={measureValues[String(key)] || ""}
              onChangeText={(value) =>
                setMeasureValues((current) => ({
                  ...current,
                  [String(key)]: value,
                }))
              }
              keyboardType="decimal-pad"
              suffix={unit}
            />
          ))}
        </>
      );
    } else if (modal === "performance") {
      title = "Registrar marca";
      onSave = () => void persistPerformance();
      content = (
        <>
          <Text style={styles.helperText}>
            Registra peso y repeticiones, sin estimar 1RM.
          </Text>
          <Field
            label="Ejercicio"
            value={performanceExercise}
            onChangeText={setPerformanceExercise}
            placeholder="Ej. Press banca"
          />
          <View style={styles.formRow}>
            <Field
              label={`Peso (${weightUnit})`}
              value={performanceWeight}
              onChangeText={setPerformanceWeight}
              keyboardType="decimal-pad"
            />
            <Field
              label="Repeticiones"
              value={performanceReps}
              onChangeText={setPerformanceReps}
              keyboardType="numeric"
            />
          </View>
        </>
      );
    } else if (modal === "group") {
      const routine = routines.find((item) => item.id === groupRoutineId);
      title = "Agrupar ejercicios";
      saveLabel =
        groupType === "superset" ? "Crear superset" : "Crear circuito";
      onSave = () => void persistExerciseGrouping();
      content = routine ? (
        <>
          <Text style={styles.helperText}>
            Elige el tipo y selecciona al menos dos ejercicios. Puedes
            mantenerlos presionados para ordenar la rutina.
          </Text>
          <View style={styles.groupTypeSelector}>
            {(["superset", "circuit"] as const).map((type) => {
              const selected = groupType === type;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setGroupType(type)}
                  style={[
                    styles.groupTypeOption,
                    selected && styles.groupTypeOptionSelected,
                  ]}>
                  <Text
                    style={[
                      styles.groupTypeTitle,
                      selected && styles.groupTypeTitleSelected,
                    ]}>
                    {type === "superset" ? "Superset" : "Circuito"}
                  </Text>
                  <Text style={styles.groupTypeDescription}>
                    {type === "superset"
                      ? "Alternar ejercicios serie a serie"
                      : "Completar varias rondas"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.fieldLabel}>
            Ejercicios seleccionados: {groupSelectedIds.length}
          </Text>
          {routine.exercises.map((exercise) => {
            const selected = groupSelectedIds.includes(exercise.id);
            return (
              <Pressable
                key={exercise.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() =>
                  setGroupSelectedIds((ids) =>
                    selected
                      ? ids.filter((id) => id !== exercise.id)
                      : [...ids, exercise.id],
                  )
                }
                style={[
                  styles.groupExerciseOption,
                  selected && styles.groupExerciseOptionSelected,
                ]}>
                <View
                  style={[
                    styles.groupCheckbox,
                    selected && styles.groupCheckboxSelected,
                  ]}>
                  <Text style={styles.groupCheckboxMark}>
                    {selected ? "✓" : ""}
                  </Text>
                </View>
                <Text style={styles.groupExerciseName}>{exercise.name}</Text>
                {exercise.groupType ? (
                  <Text style={styles.metaText}>
                    {exercise.groupType === "superset"
                      ? "En superset"
                      : "En circuito"}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </>
      ) : (
        <Text style={styles.bodyText}>No se encontró la rutina.</Text>
      );
    } else if (modal === "library") {
      title = "Biblioteca de ejercicios";
      saveLabel =
        libraryRoutineId || libraryUseForSession
          ? "Volver al ejercicio"
          : "Cerrar";
      onSave = closeExerciseLibrary;
      const muscleGroups = [
        ...new Set(exerciseLibrary.map((entry) => entry.muscleGroup)),
      ].sort((a, b) => a.localeCompare(b, "es"));
      const query = librarySearch.trim().toLocaleLowerCase("es");
      const filtered = exerciseLibrary.filter(
        (entry) =>
          (!libraryMuscleFilter || entry.muscleGroup === libraryMuscleFilter) &&
          (!query ||
            [
              entry.name,
              entry.muscleGroup,
              entry.equipment,
              entry.instructions,
            ].some((value) => value.toLocaleLowerCase("es").includes(query))),
      );
      content = (
        <>
          <Text style={styles.helperText}>
            {libraryRoutineId || libraryUseForSession
              ? "Elige un ejercicio; sus instrucciones y alternativas quedarán vinculadas a la rutina y al historial."
              : "Explora los grupos musculares, el equipo y las indicaciones. Tus ejercicios personalizados también permanecen aquí."}
          </Text>
          <Field
            label="Buscar"
            value={librarySearch}
            onChangeText={setLibrarySearch}
            placeholder="Nombre, músculo o equipo"
          />
          <View style={styles.dayChips}>
            {["", ...muscleGroups].map((group) => {
              const selected = libraryMuscleFilter === group;
              return (
                <Pressable
                  key={group || "all"}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setLibraryMuscleFilter(group)}
                  style={[styles.dayChip, selected && styles.dayChipSelected]}>
                  <Text
                    style={[
                      styles.dayChipText,
                      selected && styles.dayChipTextSelected,
                    ]}>
                    {group || "Todos"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {libraryFormOpen ? (
            <Card style={styles.libraryForm}>
              <Text style={styles.sectionTitle}>
                {libraryEditingId
                  ? "Editar ejercicio"
                  : "Nuevo ejercicio personalizado"}
              </Text>
              <Field
                label="Nombre"
                value={libraryName}
                onChangeText={setLibraryName}
                placeholder="Ej. Remo con banda"
              />
              <Field
                label="Grupo muscular principal"
                value={libraryMuscleGroup}
                onChangeText={setLibraryMuscleGroup}
                placeholder="Ej. Espalda"
              />
              <Field
                label="Equipo"
                value={libraryEquipment}
                onChangeText={setLibraryEquipment}
                placeholder="Ej. Banda elástica"
              />
              <Field
                label="Instrucciones"
                value={libraryInstructions}
                onChangeText={setLibraryInstructions}
                multiline
                placeholder="Puntos técnicos que quieras recordar"
              />
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Tipo de carga</Text>
                <View style={styles.dayChips}>
                  {(
                    [
                      { value: null, label: "Automático" },
                      { value: true, label: "Peso corporal" },
                      { value: false, label: "Con carga" },
                    ] as const
                  ).map((option) => {
                    const selected = libraryIsBodyweight === option.value;
                    return (
                      <Pressable
                        key={option.label}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setLibraryIsBodyweight(option.value)}
                        style={[
                          styles.dayChip,
                          selected && styles.dayChipSelected,
                        ]}>
                        <Text
                          style={[
                            styles.dayChipText,
                            selected && styles.dayChipTextSelected,
                          ]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.helperText}>
                  Automático detecta el peso corporal por nombre y equipo.
                  Fíjalo manualmente para que nunca pida peso al registrar.
                </Text>
              </View>
              <Button
                title={libraryEditingId ? "Guardar cambios" : "Crear ejercicio"}
                onPress={() => void persistLibraryEntry()}
              />
            </Card>
          ) : null}
          {filtered.length ? (
            filtered.map((entry) => (
              <Card key={entry.id} style={styles.libraryEntry}>
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseName}>{entry.name}</Text>
                    <Text style={styles.metaText}>
                      {entry.muscleGroup} ·{" "}
                      {entry.equipment || "Equipo no especificado"}
                    </Text>
                  </View>
                  {entry.isCustom ? (
                    <Text style={styles.libraryCustomBadge}>PERSONAL</Text>
                  ) : null}
                </View>
                {entry.instructions ? (
                  <Text style={styles.libraryDescription}>
                    {entry.instructions}
                  </Text>
                ) : null}
                <View style={styles.buttonRow}>
                  <Button
                    title="Editar ficha"
                    variant="secondary"
                    small
                    onPress={() => openLibraryForm(entry)}
                  />
                  {libraryRoutineId || libraryUseForSession ? (
                    <Button
                      title={
                        libraryRoutineId ? "Usar en rutina" : "Añadir a sesión"
                      }
                      small
                      onPress={() => selectLibraryEntry(entry)}
                    />
                  ) : null}
                </View>
              </Card>
            ))
          ) : (
            <EmptyState
              title="No hay coincidencias"
              text="Prueba otro nombre o grupo muscular, o crea un ejercicio personalizado."
            />
          )}
          <Button
            title={
              libraryFormOpen
                ? "Cancelar edición"
                : "+ Crear ejercicio personalizado"
            }
            variant="secondary"
            onPress={() =>
              libraryFormOpen ? setLibraryFormOpen(false) : openLibraryForm()
            }
          />
          <Text style={styles.helperText}>
            Los ejercicios no se eliminan para conservar el historial asociado.
          </Text>
        </>
      );
    }
    return (
      <Modal
        visible={isVisible}
        animationType="fade"
        transparent
        onRequestClose={() =>
          modal === "library" ? closeExerciseLibrary() : setModal(null)
        }>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <BlurView
            intensity={20}
            tint={currentColors.statusBar === "dark" ? "light" : "dark"}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalTop}>
              <Pressable
                style={styles.modalCloseContainer}
                hitSlop={15}
                onPress={() =>
                  modal === "library" ? closeExerciseLibrary() : setModal(null)
                }>
                <Ionicons name="close" style={styles.modalClose} />
              </Pressable>
            </View>
            <Text style={styles.modalTitle}>{title}</Text>
            <NestableScrollContainer
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.modalContent}>
              {content}
            </NestableScrollContainer>
            <Button
              title={saveLabel}
              onPress={onSave}
              disabled={saveDisabled}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  }
}
