import { StatusBar } from "expo-status-bar";
import { Card, SectionTitle, Field, Button } from "../../components/ui";
import Logo from "../../components/Logo";
import { useThemeStyles } from "../../hooks/useTheme";
import { Pressable, ScrollView, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  WEEKDAYS,
  buildWeeklyCoachInsights,
  formatDate,
  weekdayName,
  displayNumber,
} from "../../utils/workout";
import { SessionCard, EmptyState } from "../../components/WorkoutParts";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

export default function HomeScreen() {
  const {
    showOnboarding,
    routines,
    sessions,
    weekSessions,
    measurements,
    records,
    active,
    profileName,
    profileTrainingDays,
    onboardingName,
    setOnboardingName,
    onboardingWeight,
    setOnboardingWeight,
    onboardingSystem,
    setOnboardingSystem,
    onboardingDays,
    setOnboardingDays,
    onboardingSaving,
    weightUnit,
    todayRoutine,
    lastMeasure,
    getWeekStart,
    completeOnboarding,
    openRoutine,
    startWorkout,
    navigateTo,
    presentationMode,
  } = useWorkout();
  const { COLORS: currentColors, styles } = useThemeStyles();
  function renderHeader(title: string, subtitle: string) {
    return <ScreenHeader title={title} subtitle={subtitle} />;
  }
  return (
    <ScreenContainer>
      {showOnboarding ? renderOnboarding() : renderHome()}
    </ScreenContainer>
  );

  function renderHome() {
    const currentWeek = weekSessions.length;
    const volume = weekSessions.reduce(
      (total, session) =>
        total +
        session.exercises.reduce(
          (subtotal, exercise) =>
            subtotal +
            exercise.sets.reduce(
              (sum, set) => sum + (set.weight || 0) * (set.reps || 0),
              0,
            ),
          0,
        ),
      0,
    );
    const assignedTrainingDays = [
      ...new Set(routines.flatMap((routine) => routine.days)),
    ].length;
    const weeklyGoal = profileTrainingDays.length || assignedTrainingDays;
    const weightReadings = measurements
      .filter((entry) => entry.weight !== null)
      .slice(0, 6)
      .reverse();
    const weightValues = weightReadings.map((entry) => Number(entry.weight));
    const minWeight = weightValues.length ? Math.min(...weightValues) : 0;
    const maxWeight = weightValues.length ? Math.max(...weightValues) : 0;
    const weightChange =
      weightValues.length > 1
        ? weightValues[weightValues.length - 1] - weightValues[0]
        : null;
    const latestRecord = records[0];
    const coachInsights = buildWeeklyCoachInsights({
      sessions,
      weekSessions,
      routines,
      profileTrainingDays,
      records,
      measurements,
      weekStart: getWeekStart(),
      weightUnit,
    });
    return (
      <>
        {renderHeader(
          `Hola${profileName ? `, ${profileName}` : ""}.`,
          "Este es tu resumen. ¿Listo para entrenar?",
        )}
        {active ? (
          <Pressable
            style={styles.activeBanner}
            onPress={() => navigateTo("Entrenar")}>
            <Text style={styles.activeBannerTitle}>
              Sesión en curso · {active.name}
            </Text>
            <Text style={styles.activeBannerSub}>
              Toca para continuar registrando tus series →
            </Text>
          </Pressable>
        ) : null}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>SESIONES ESTA SEMANA</Text>
            <Text style={styles.statValue}>
              {currentWeek}
              <Text style={styles.statTarget}>
                {weeklyGoal ? ` / ${weeklyGoal}` : ""}
              </Text>
            </Text>
            <View style={styles.goalTrack}>
              <View
                style={[
                  styles.goalFill,
                  {
                    width: `${weeklyGoal ? Math.min(100, (currentWeek / weeklyGoal) * 100) : 0}%`,
                  },
                ]}
              />
            </View>
            <Text style={styles.statFoot}>
              {weeklyGoal ? "de tu objetivo semanal" : "sin objetivo definido"}
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>VOLUMEN DE CARGA EXTERNA</Text>
            <Text style={styles.statValue}>{displayNumber(volume, 0)}</Text>
            <Text style={styles.statFoot}>
              {weightUnit} × reps · sin peso corporal
            </Text>
          </Card>
        </View>
        <Card>
          <Text style={styles.sectionTitle}>Tu semana en perspectiva</Text>
          {coachInsights.map((insight) => (
            <View key={insight.id} style={styles.analyticsWeekRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exerciseName}>{insight.title}</Text>
                <Text style={styles.metaText}>{insight.detail}</Text>
              </View>
            </View>
          ))}
        </Card>
        <Card style={styles.todayCard}>
          <Text style={[styles.cardKicker, styles.todayCardKicker]}>
            HOY · {weekdayName(new Date().getDay()).toLocaleUpperCase("es")}
          </Text>
          <Text style={[styles.cardTitle, styles.todayCardTitle]}>
            {todayRoutine?.name || "Día libre"}
          </Text>
          <Text style={[styles.bodyText, styles.todayCardBody]}>
            {todayRoutine
              ? `${todayRoutine.exercises.length} ejercicios. La app recordará tu última sesión.`
              : "No hay rutina asignada. Puedes iniciar una sesión libre."}
          </Text>
          <Button
            title={
              active
                ? "Continuar sesión"
                : todayRoutine
                  ? "Iniciar entrenamiento →"
                  : "Sesión libre →"
            }
            onPress={() =>
              active ? navigateTo("Entrenar") : void startWorkout(todayRoutine)
            }
          />
        </Card>
        <SectionTitle
          title="Plan semanal"
          action={presentationMode ? "Ver rutinas" : "Editar"}
          onAction={() => navigateTo("Rutinas")}
        />
        <Card>
          {WEEKDAYS.map((day) => {
            const routine = routines.find((item) =>
              item.days.includes(day.index),
            );
            return (
              <View key={day.index} style={styles.scheduleRow}>
                <Text style={styles.scheduleDay}>{day.short}</Text>
                <Text
                  style={
                    routine ? styles.scheduleRoutine : styles.scheduleRest
                  }>
                  {routine?.name || "Descanso"}
                </Text>
                <Text
                  style={routine ? styles.scheduleMark : styles.scheduleDash}>
                  {routine ? "●" : "—"}
                </Text>
              </View>
            );
          })}
          {routines.length === 0 && !presentationMode ? (
            <Button
              title="Crear mi rutina"
              variant="secondary"
              onPress={() => openRoutine()}
            />
          ) : null}
        </Card>
        <SectionTitle
          title="Medidas recientes"
          action="Ver todas"
          onAction={() => navigateTo("Progreso")}
        />
        <Card>
          {lastMeasure ? (
            <View style={styles.metricInline}>
              <View>
                <Text style={styles.statLabel}>Peso corporal</Text>
                <Text style={styles.cardTitle}>
                  {displayNumber(lastMeasure.weight)} {weightUnit}
                </Text>
              </View>
              <View>
                <Text style={styles.statLabel}>Grasa corporal</Text>
                <Text style={styles.cardTitle}>
                  {displayNumber(lastMeasure.bodyFat)}%
                </Text>
              </View>
              <Text style={styles.metaText}>
                {formatDate(lastMeasure.date)}
              </Text>
            </View>
          ) : (
            <Text style={styles.bodyText}>
              Aún no registras medidas corporales.
            </Text>
          )}
        </Card>
        <SectionTitle
          title="Evolución del peso"
          action="Ver progreso"
          onAction={() => navigateTo("Progreso")}
        />
        <Card>
          {weightReadings.length ? (
            <>
              <View style={styles.chartHeader}>
                <View>
                  <Text style={styles.statLabel}>ÚLTIMO REGISTRO</Text>
                  <Text style={styles.chartMainValue}>
                    {displayNumber(weightValues[weightValues.length - 1])}{" "}
                    <Text style={styles.metricUnit}>{weightUnit}</Text>
                  </Text>
                </View>
                {weightChange !== null ? (
                  <Text
                    style={[
                      styles.chartChange,
                      weightChange < 0 && styles.chartChangeDown,
                    ]}>
                    {weightChange > 0 ? "+" : ""}
                    {displayNumber(weightChange)} {weightUnit}
                  </Text>
                ) : null}
              </View>
              <View style={styles.weightChart}>
                {weightReadings.map((entry, index) => {
                  const value = Number(entry.weight);
                  const height =
                    maxWeight === minWeight
                      ? 34
                      : 18 +
                        ((value - minWeight) / (maxWeight - minWeight)) * 36;
                  return (
                    <View key={entry.id} style={styles.weightChartColumn}>
                      <Text style={styles.weightChartValue}>
                        {displayNumber(value, 0)}
                      </Text>
                      <View style={styles.weightChartTrack}>
                        <View
                          style={[
                            styles.weightChartBar,
                            { height },
                            index === weightReadings.length - 1 &&
                              styles.weightChartBarCurrent,
                          ]}
                        />
                      </View>
                      <Text style={styles.weightChartDate}>
                        {formatDate(entry.date, {
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.chartCaption}>
                {weightReadings.length === 1
                  ? "Añade mediciones semanales para ver tu tendencia."
                  : "Comparación de tus últimas mediciones semanales."}
              </Text>
            </>
          ) : (
            <Text style={styles.bodyText}>
              Registra tu peso para empezar a ver su evolución.
            </Text>
          )}
        </Card>
        <SectionTitle
          title="Último récord"
          action="Ver marcas"
          onAction={() => navigateTo("Progreso")}
        />
        {latestRecord ? (
          <Card style={styles.recordHighlight}>
            <View style={styles.prBadge}>
              <Text style={styles.prBadgeText}>PR</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>
                {presentationMode
                  ? "ÚLTIMO RÉCORD"
                  : latestRecord.source === "auto"
                    ? "RÉCORD DETECTADO"
                    : "REGISTRO MANUAL"}
              </Text>
              <Text style={styles.cardTitle}>{latestRecord.exerciseName}</Text>
              <Text style={styles.prValue}>
                {latestRecord.weight > 0
                  ? `${displayNumber(latestRecord.weight)} ${weightUnit} × ${latestRecord.reps} reps`
                  : `${latestRecord.reps} reps`}
              </Text>
              <Text style={styles.metaText}>
                {formatDate(latestRecord.date)}
              </Text>
            </View>
          </Card>
        ) : (
          <EmptyState
            title="Tu próximo récord empieza aquí"
            text="Al registrar una nueva marca, aparecerá en este resumen."
          />
        )}
        <SectionTitle
          title="Sesiones recientes"
          action="Historial"
          onAction={() => navigateTo("Sesiones")}
        />
        {weekSessions.slice(0, 3).map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            onOpen={() => navigateTo("Sesiones")}
          />
        ))}
      </>
    );
  }

  function renderOnboarding() {
    return (
      <GestureHandlerRootView style={styles.app}>
        <StatusBar style={currentColors.statusBar} />
        <ScrollView
          contentContainerStyle={styles.onboardingScroll}
          keyboardShouldPersistTaps="handled">
          <View style={{ marginBottom: 20, alignSelf: "flex-start" }}>
            <Logo width={60} height={51} />
          </View>
          <Text style={styles.eyebrow}>BIENVENIDO A DIARIO FIT</Text>
          <Text style={styles.welcomeTitle}>
            Tu entrenamiento,{`\n`}a tu manera.
          </Text>
          <Text style={styles.welcomeDescription}>
            Personalicemos tu diario. Lo opcional lo puedes completar después;
            tus datos se quedan en este dispositivo.
          </Text>
          <Card style={styles.onboardingCard}>
            <Field
              label="¿Cómo te llamamos? *"
              value={onboardingName}
              onChangeText={setOnboardingName}
              placeholder="Tu nombre"
            />
            <Text style={[styles.fieldLabel, styles.daysLabel]}>Unidades</Text>
            <View style={styles.unitSelector}>
              {(["metric", "imperial"] as const).map((system) => {
                const selected = onboardingSystem === system;
                return (
                  <Pressable
                    key={system}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setOnboardingSystem(system)}
                    style={[
                      styles.unitOption,
                      selected && styles.unitOptionSelected,
                    ]}>
                    <Text
                      style={[
                        styles.unitOptionTitle,
                        selected && styles.unitOptionTitleSelected,
                      ]}>
                      {system === "metric" ? "Métricas" : "Imperiales"}
                    </Text>
                    <Text
                      style={[
                        styles.unitOptionSubtitle,
                        selected && styles.unitOptionTitleSelected,
                      ]}>
                      {system === "metric" ? "kg · cm" : "lb · in"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Field
              label={`Peso actual · opcional (${onboardingSystem === "imperial" ? "lb" : "kg"})`}
              value={onboardingWeight}
              onChangeText={setOnboardingWeight}
              keyboardType="decimal-pad"
              placeholder="—"
            />
            <Text style={[styles.fieldLabel, styles.daysLabel]}>
              ¿Qué días sueles entrenar? · opcional
            </Text>
            <View style={styles.dayChips}>
              {WEEKDAYS.map((day) => {
                const selected = onboardingDays.includes(day.index);
                return (
                  <Pressable
                    key={day.index}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() =>
                      setOnboardingDays((days) =>
                        selected
                          ? days.filter((value) => value !== day.index)
                          : [...days, day.index],
                      )
                    }
                    style={[
                      styles.dayChip,
                      selected && styles.dayChipSelected,
                    ]}>
                    <Text
                      style={[
                        styles.dayChipText,
                        selected && styles.dayChipTextSelected,
                      ]}>
                      {day.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>
              Podrás completar tus medidas y rutinas más tarde.
            </Text>
            <Button
              title={onboardingSaving ? "Guardando…" : "Empezar mi diario →"}
              disabled={onboardingSaving || !onboardingName.trim()}
              onPress={() => void completeOnboarding()}
            />
          </Card>
          <Text style={styles.privacyNote}>
            🔒 Sin cuenta, sin nube. Tu información de entrenamiento permanece
            en tu teléfono.
          </Text>
        </ScrollView>
      </GestureHandlerRootView>
    );
  }
}
