import { Card, SectionTitle, Button } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import { Alert, Pressable, Text, View } from "react-native";
import { weekdayName } from "../../utils/workout";
import { EmptyState } from "../../components/WorkoutParts";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

export default function RoutinesScreen() {
  const { routines, openRoutine, openExerciseLibrary, duplicateRoutine, startWorkout, removeRoutine } = useWorkout();
  const { styles } = useThemeStyles();
  function renderHeader(title: string, subtitle: string) { return <ScreenHeader title={title} subtitle={subtitle} />; }
  return <ScreenContainer nested>{renderRoutines()}</ScreenContainer>;

function renderRoutines() {
    return (
      <>
        {renderHeader(
          "Rutinas",
          "Asigna ejercicios a tus días y olvídate de volver a escribirlos.",
        )}
        <SectionTitle
          title="Mis plantillas"
          action="Biblioteca de ejercicios"
          onAction={() => openExerciseLibrary()}
        />
        <Button title="+ Nueva rutina" onPress={() => openRoutine()} />
        {routines.length === 0 ? (
          <EmptyState
            title="Aún no tienes rutinas"
            text="Crea una plantilla y asígnala a tus días de entrenamiento."
          />
        ) : null}
        {routines.map((routine) => (
          <Card key={routine.id} style={styles.routineCard}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{routine.name}</Text>
                <Text style={styles.bodyText}>
                  {routine.days.length
                    ? routine.days.map(weekdayName).join(" · ")
                    : "Sin días asignados"}
                </Text>
              </View>
              <Pressable onPress={() => openRoutine(routine)}>
                <Text style={styles.actionText}>Editar</Text>
              </Pressable>
            </View>
            <Text style={styles.metaText}>
              {routine.exercises.length}{" "}
              {routine.exercises.length === 1 ? "ejercicio" : "ejercicios"}
            </Text>
            <View style={styles.buttonRow}>
              <Button
                title="Iniciar"
                small
                onPress={() => void startWorkout(routine)}
              />
              <Button
                title="Duplicar"
                variant="secondary"
                small
                onPress={() => void duplicateRoutine(routine)}
              />
              <Button
                title="Borrar"
                variant="danger"
                small
                onPress={() =>
                  Alert.alert(
                    "Borrar rutina",
                    "El historial de sesiones se conservará.",
                    [
                      { text: "Cancelar", style: "cancel" },
                      {
                        text: "Borrar",
                        style: "destructive",
                        onPress: () =>
                          void removeRoutine(routine.id),
                      },
                    ],
                  )
                }
              />
            </View>
          </Card>
        ))}
      </>
    );
  }
}
