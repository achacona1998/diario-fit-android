import { Card, SectionTitle } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import { Alert, Text } from "react-native";
import { useState } from "react";
import type { WorkoutSession } from "../../database";
import {
  displayNumber,
  isTimedExercise,
  sessionDuration,
} from "../../utils/workout";
import { SessionCard } from "../../components/WorkoutParts";
import SessionEditorModal from "../../components/SessionEditorModal";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

export default function SessionsScreen() {
  const {
    sessions,
    weekSessions,
    weightUnit,
    presentationMode,
    removeSession,
  } = useWorkout();
  const { styles } = useThemeStyles();
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const editingSession = editingSessionId
    ? ([...weekSessions, ...sessions].find(
        (session) => session.id === editingSessionId,
      ) ?? null)
    : null;
  const openEditor = presentationMode
    ? undefined
    : (session: WorkoutSession) => setEditingSessionId(session.id);
  function renderHeader(title: string, subtitle: string) {
    return <ScreenHeader title={title} subtitle={subtitle} />;
  }
  return (
    <ScreenContainer>
      {renderSessions()}
      <SessionEditorModal
        session={editingSession}
        onClose={() => setEditingSessionId(null)}
      />
    </ScreenContainer>
  );

  function renderSessions() {
    const days = weekSessions;
    return (
      <>
        {renderHeader(
          "Sesiones",
          "Esta semana primero; el historial completo está debajo.",
        )}
        <Card>
          <Text style={styles.cardKicker}>ESTA SEMANA · DESDE EL LUNES</Text>
          <Text style={styles.cardTitle}>{days.length} sesiones</Text>
          {days.length === 0 ? (
            <Text style={styles.bodyText}>
              Todavía no hay sesiones esta semana.
            </Text>
          ) : (
            days.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                onOpen={() => showSessionAlert(session)}
                onEdit={openEditor ? () => openEditor(session) : undefined}
                onDelete={
                  presentationMode
                    ? undefined
                    : () =>
                        Alert.alert(
                          "Borrar sesión",
                          "Esta acción no se puede deshacer.",
                          [
                            { text: "Cancelar", style: "cancel" },
                            {
                              text: "Borrar",
                              style: "destructive",
                              onPress: () => void removeSession(session.id),
                            },
                          ],
                        )
                }
              />
            ))
          )}
        </Card>
        <SectionTitle title="Historial reciente" />
        {sessions
          .filter(
            (session) => !days.some((current) => current.id === session.id),
          )
          .map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onOpen={() => showSessionAlert(session)}
              onEdit={openEditor ? () => openEditor(session) : undefined}
              onDelete={
                presentationMode
                  ? undefined
                  : () =>
                      Alert.alert(
                        "Borrar sesión",
                        "Esta acción no se puede deshacer.",
                        [
                          { text: "Cancelar", style: "cancel" },
                          {
                            text: "Borrar",
                            style: "destructive",
                            onPress: () => void removeSession(session.id),
                          },
                        ],
                      )
              }
            />
          ))}
      </>
    );
  }

  function showSessionAlert(session: WorkoutSession) {
    const details = session.exercises
      .map((exercise) => {
        const unit = isTimedExercise(exercise) ? "seg" : "reps";
        const sets = exercise.sets
          .filter((set) => set.reps !== null)
          .map((set) =>
            set.weight === null
              ? `${set.reps} ${unit} · RIR ${displayNumber(set.rir)}`
              : `${displayNumber(set.weight)} ${weightUnit} × ${set.reps} · RIR ${displayNumber(set.rir)}`,
          )
          .join("\n");
        return `${exercise.name}\n${sets || "Sin series registradas"}${exercise.notes ? `\nNotas: ${exercise.notes}` : ""}`;
      })
      .join("\n\n");
    const context = [
      `Duración: ${sessionDuration(session)}`,
      session.energyRating === null
        ? null
        : `Energía: ${session.energyRating}/5`,
      session.sleepHours === null
        ? null
        : `Sueño: ${displayNumber(session.sleepHours)} h`,
      session.waterMl === null ? null : `Agua tomada: ${session.waterMl} ml`,
      session.discomfortNotes ? `Molestias: ${session.discomfortNotes}` : null,
      session.supplements ? `Suplementos: ${session.supplements}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    Alert.alert(
      `${session.name} · #${session.sessionNumber}`,
      `${context ? `${context}\n\n` : ""}${details}${session.conclusions ? `\n\nConclusiones: ${session.conclusions}` : ""}`,
    );
  }
}
