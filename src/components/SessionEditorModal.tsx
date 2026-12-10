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
import type { WorkoutSession } from "../database";
import { Button } from "./ui";
import { SetLine } from "./WorkoutParts";
import { useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";
import {
  formatDate,
  isBodyweightExercise,
  isTimedExercise,
} from "../utils/workout";

export default function SessionEditorModal({
  session,
  onClose,
}: {
  session: WorkoutSession | null;
  onClose: () => void;
}) {
  const { exerciseLibrary, saveSet, weightUnit } = useWorkout();
  const { COLORS, styles } = useThemeStyles();
  return (
    <Modal
      visible={session !== null}
      animationType="fade"
      transparent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <BlurView
          intensity={20}
          tint={COLORS.statusBar === "dark" ? "light" : "dark"}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.modalSheet}>
          <View style={styles.modalTop}>
            <Pressable
              style={styles.modalCloseContainer}
              hitSlop={15}
              onPress={onClose}>
              <Ionicons name="close" style={styles.modalClose} />
            </Pressable>
          </View>
          <Text style={styles.modalTitle}>Editar sesión</Text>
          {session ? (
            <NestableScrollContainer
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.modalContent}>
              <Text style={styles.metaText}>
                {session.name} · #{session.sessionNumber} ·{" "}
                {formatDate(session.date)}
              </Text>
              <Text style={styles.helperText}>
                Los cambios en sesiones finalizadas quedan registrados en la
                auditoría. Cada serie se guarda al salir de un campo.
              </Text>
              {session.exercises.map((exercise) => {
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
                return (
                  <View key={exercise.id} style={styles.editorExercise}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    {exercise.sets.length ? (
                      exercise.sets.map((set) => (
                        <SetLine
                          key={set.id}
                          set={set}
                          onSave={saveSet}
                          weightUnit={weightUnit}
                          bodyweight={bodyweight}
                          timed={timed}
                        />
                      ))
                    ) : (
                      <Text style={styles.metaText}>Sin series registradas</Text>
                    )}
                  </View>
                );
              })}
            </NestableScrollContainer>
          ) : null}
          <Button title="Listo" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
