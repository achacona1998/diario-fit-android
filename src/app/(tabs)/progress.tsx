import { Card, SectionTitle, Field } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { ExerciseProgressPoint, Measurement } from "../../database";
import {
  MEASURE_FIELDS,
  formatDate,
  localDateString,
  displayNumber,
  isBodyweightExercise,
  isTimedExercise,
  ProgressRange,
  ProgressMetric,
} from "../../utils/workout";
import { EmptyState } from "../../components/WorkoutParts";
import { useWorkout } from "../../hooks/useWorkout";
import ScreenHeader from "../../components/ScreenHeader";
import ScreenContainer from "../../components/ScreenContainer";

export default function ProgressScreen() {
  const {
    measurements,
    records,
    personalRecords,
    weeklyMuscleVolume,
    weeklySessionCounts,
    plannedWorkoutCount,
    progressExercises,
    selectedProgressExercise,
    setSelectedProgressExercise,
    progressRange,
    setProgressRange,
    progressRangeStartInput,
    setProgressRangeStartInput,
    progressRangeEndInput,
    setProgressRangeEndInput,
    progressMetric,
    setProgressMetric,
    exerciseProgress,
    progressLoading,
    progressError,
    setModal,
    setPerformanceWeight,
    setPerformanceReps,
    setPerformanceExercise,
    weightUnit,
    openMeasurement,
    getWeekStart,
    presentationMode,
  } = useWorkout();
  const { styles } = useThemeStyles();
  const selectProgressExercise = (name: string) => {
    setSelectedProgressExercise(name);
    // Los ejercicios de peso corporal no tienen carga: por defecto mostramos reps.
    if (progressMetric === "weight" && isBodyweightExercise({ name })) {
      setProgressMetric("reps");
    }
  };
  function renderHeader(title: string, subtitle: string) {
    return <ScreenHeader title={title} subtitle={subtitle} />;
  }
  return <ScreenContainer>{renderProgress()}</ScreenContainer>;

  function renderProgress() {
    const previousMeasure = measurements[1];
    const currentWeekStart = getWeekStart();
    const analysisWeeks = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(`${currentWeekStart}T12:00:00`);
      date.setDate(date.getDate() - 7 * index);
      return localDateString(date);
    });
    const recentWeightMeasures = measurements
      .filter((item) => item.weight !== null)
      .slice(0, 3);
    const previousWeightMeasures = measurements
      .filter((item) => item.weight !== null)
      .slice(3, 6);
    const meanWeight = (entries: Measurement[]) =>
      entries.length
        ? entries.reduce((sum, item) => sum + Number(item.weight), 0) /
          entries.length
        : null;
    const recentWeightMean = meanWeight(recentWeightMeasures);
    const previousWeightMean = meanWeight(previousWeightMeasures);
    const weightTrend =
      recentWeightMean !== null && previousWeightMean !== null
        ? recentWeightMean - previousWeightMean
        : null;
    const thisWeekMuscleVolume = weeklyMuscleVolume.filter(
      (item) => item.weekStart === currentWeekStart,
    );
    const weeklyExternalVolume = thisWeekMuscleVolume.reduce(
      (total, item) => total + item.volume,
      0,
    );
    const weeklyWeightedSets = thisWeekMuscleVolume.reduce(
      (total, item) => total + item.weightedSets,
      0,
    );
    const weeklyBodyweightSets = thisWeekMuscleVolume.reduce(
      (total, item) => total + item.bodyweightSets,
      0,
    );
    const timedExercise = isTimedExercise({ name: selectedProgressExercise });
    const metricOptions: {
      key: ProgressMetric;
      label: string;
      unit: string;
    }[] = [
      { key: "weight", label: "Peso", unit: weightUnit },
      {
        key: "reps",
        label: timedExercise ? "Tiempo" : "Repeticiones",
        unit: timedExercise ? "seg" : "reps",
      },
      { key: "volume", label: "Volumen", unit: `${weightUnit}·reps` },
    ];
    const metric =
      metricOptions.find((item) => item.key === progressMetric) ||
      metricOptions[0];
    const progressValue = (point: ExerciseProgressPoint): number | null =>
      progressMetric === "weight"
        ? point.bestWeight
        : progressMetric === "reps"
          ? point.bestReps
          : point.volume;
    const chartPoints = exerciseProgress
      .map((point) => ({ point, value: progressValue(point) }))
      .filter(
        (item): item is { point: ExerciseProgressPoint; value: number } =>
          item.value !== null && Number.isFinite(item.value),
      );
    const values = chartPoints.map((item) => item.value);
    const minValue = values.length ? Math.min(...values) : 0;
    const maxValue = values.length ? Math.max(...values) : 0;
    const latestPoint = chartPoints.at(-1);
    const previousPoint = chartPoints.at(-2);
    const change =
      latestPoint && previousPoint
        ? latestPoint.value - previousPoint.value
        : null;
    return (
      <>
        {renderHeader(
          "Progreso",
          "Medidas corporales y marcas de rendimiento.",
        )}
        <SectionTitle
          title="Medidas semanales"
          action="+ Registrar"
          onAction={() => openMeasurement()}
        />
        {measurements.map((entry, index) => (
          <Pressable key={entry.id} onPress={() => openMeasurement(entry)}>
            <Card style={styles.measureCard}>
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.cardTitle}>{formatDate(entry.date)}</Text>
                  <Text style={styles.metaText}>
                    Semana del {entry.weekStart}
                  </Text>
                </View>
                <Text style={styles.actionText}>Editar</Text>
              </View>
              <View style={styles.metricGrid}>
                {MEASURE_FIELDS.filter(({ key }) => entry[key] !== null)
                  .slice(0, 6)
                  .map(({ key, label, unit }) => {
                    const nowValue = Number(entry[key]);
                    const oldValue = previousMeasure?.[key];
                    const delta =
                      oldValue === null || oldValue === undefined
                        ? null
                        : nowValue - Number(oldValue);
                    return (
                      <View key={String(key)} style={styles.metricCell}>
                        <Text style={styles.statLabel}>{label}</Text>
                        <Text style={styles.metricValue}>
                          {displayNumber(nowValue)}{" "}
                          <Text style={styles.metricUnit}>{unit}</Text>
                        </Text>
                        {index === 0 ? (
                          <Text style={styles.statFoot}>
                            {delta === null
                              ? "Sin medición previa"
                              : `Δ ${delta > 0 ? "+" : ""}${displayNumber(delta)} ${unit}`}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
              </View>
            </Card>
          </Pressable>
        ))}
        {measurements.length === 0 ? (
          <EmptyState
            title="Sin mediciones"
            text="Registra una medición semanal y compara tus cambios."
          />
        ) : null}
        <SectionTitle title="Progreso por ejercicio" />
        <Card>
          {progressExercises.length ? (
            <>
              <Text style={styles.fieldLabel}>Ejercicio</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.progressChipScroll}>
                {progressExercises.map((name) => {
                  const selected = selectedProgressExercise === name;
                  return (
                    <Pressable
                      key={name}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => selectProgressExercise(name)}
                      style={[
                        styles.progressChip,
                        selected && styles.progressChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.progressChipText,
                          selected && styles.progressChipTextSelected,
                        ]}>
                        {name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={styles.fieldLabel}>Periodo</Text>
              <View style={styles.progressChips}>
                {(
                  [
                    ["week", "Semana"],
                    ["month", "Mes"],
                    ["custom", "Rango"],
                    ["all", "Todo"],
                  ] as [ProgressRange, string][]
                ).map(([range, label]) => {
                  const selected = progressRange === range;
                  return (
                    <Pressable
                      key={range}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setProgressRange(range)}
                      style={[
                        styles.progressChip,
                        selected && styles.progressChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.progressChipText,
                          selected && styles.progressChipTextSelected,
                        ]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {progressRange === "custom" ? (
                <View style={styles.formRow}>
                  <Field
                    label="Desde (AAAA-MM-DD)"
                    value={progressRangeStartInput}
                    onChangeText={setProgressRangeStartInput}
                    placeholder="2025-01-01"
                  />
                  <Field
                    label="Hasta (AAAA-MM-DD)"
                    value={progressRangeEndInput}
                    onChangeText={setProgressRangeEndInput}
                    placeholder={localDateString()}
                  />
                </View>
              ) : null}
              <Text style={styles.fieldLabel}>Métrica</Text>
              <View style={styles.progressChips}>
                {metricOptions.map((option) => {
                  const selected = progressMetric === option.key;
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setProgressMetric(option.key)}
                      style={[
                        styles.progressChip,
                        selected && styles.progressChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.progressChipText,
                          selected && styles.progressChipTextSelected,
                        ]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {progressError ? (
                <Text style={styles.errorText}>{progressError}</Text>
              ) : null}
              {progressLoading ? (
                <Text style={styles.chartCaption}>Cargando progreso…</Text>
              ) : null}
              {!progressLoading && !progressError && latestPoint ? (
                <>
                  <View style={styles.progressSummary}>
                    <View>
                      <Text style={styles.statLabel}>
                        ÚLTIMA SESIÓN ·{" "}
                        {formatDate(latestPoint.point.date, {
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                      <Text style={styles.chartMainValue}>
                        {displayNumber(
                          latestPoint.value,
                          progressMetric === "reps" ? 0 : 1,
                        )}{" "}
                        <Text style={styles.metricUnit}>{metric.unit}</Text>
                      </Text>
                    </View>
                    {change !== null ? (
                      <Text
                        style={[
                          styles.chartChange,
                          change < 0 && styles.progressChangeDown,
                        ]}>
                        {change > 0 ? "+" : ""}
                        {displayNumber(
                          change,
                          progressMetric === "reps" ? 0 : 1,
                        )}{" "}
                        vs. anterior
                      </Text>
                    ) : null}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View
                      style={[
                        styles.progressChart,
                        { width: Math.max(chartPoints.length * 67, 250) },
                      ]}>
                      {chartPoints.map(({ point, value }) => {
                        const height =
                          maxValue === minValue
                            ? 38
                            : 17 +
                              ((value - minValue) / (maxValue - minValue)) * 55;
                        const isLatest =
                          point.sessionId === latestPoint.point.sessionId;
                        return (
                          <View
                            key={point.sessionId}
                            style={styles.progressChartColumn}>
                            <Text style={styles.progressChartValue}>
                              {displayNumber(
                                value,
                                progressMetric === "reps" ? 0 : 1,
                              )}
                            </Text>
                            <View style={styles.progressChartTrack}>
                              <View
                                style={[
                                  styles.progressChartBar,
                                  { height },
                                  isLatest && styles.progressChartBarCurrent,
                                ]}
                              />
                            </View>
                            <Text style={styles.progressChartDate}>
                              {formatDate(point.date, {
                                day: "numeric",
                                month: "short",
                              })}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                  <Text style={styles.chartCaption}>
                    {chartPoints.length}{" "}
                    {chartPoints.length === 1
                      ? "sesión registrada"
                      : "sesiones registradas"}{" "}
                    · {metric.label.toLocaleLowerCase("es")} · {metric.unit}
                  </Text>
                </>
              ) : null}
              {!progressLoading && !progressError && !chartPoints.length ? (
                <Text style={styles.bodyText}>
                  No hay series completas de este ejercicio en el periodo
                  elegido.
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.bodyText}>
              Completa una sesión con series registradas para ver aquí el
              progreso de cada ejercicio.
            </Text>
          )}
        </Card>
        <SectionTitle title="Análisis del entrenamiento" />
        <Card>
          <Text style={styles.sectionTitle}>Consistencia del plan</Text>
          {plannedWorkoutCount > 0 ? (
            <>
              <Text style={styles.analyticsMainValue}>
                {weeklySessionCounts.find(
                  (item) => item.weekStart === currentWeekStart,
                )?.completedSessions || 0}
                <Text style={styles.metricUnit}>
                  {" "}
                  / {plannedWorkoutCount} sesiones esta semana
                </Text>
              </Text>
              <View style={styles.goalTrack}>
                <View
                  style={[
                    styles.goalFill,
                    {
                      width: `${Math.min(
                        100,
                        ((weeklySessionCounts.find(
                          (item) => item.weekStart === currentWeekStart,
                        )?.completedSessions || 0) /
                          plannedWorkoutCount) *
                          100,
                      )}%`,
                    },
                  ]}
                />
              </View>
            </>
          ) : (
            <Text style={styles.bodyText}>
              Asigna días a tus rutinas para comparar tus sesiones con un plan.
            </Text>
          )}
          {analysisWeeks.map((weekStart) => {
            const count =
              weeklySessionCounts.find((item) => item.weekStart === weekStart)
                ?.completedSessions || 0;
            return (
              <View key={weekStart} style={styles.analyticsWeekRow}>
                <Text style={styles.metaText}>
                  Semana del{" "}
                  {formatDate(weekStart, { day: "numeric", month: "short" })}
                </Text>
                <Text style={styles.analyticsWeekCount}>
                  {count}
                  {plannedWorkoutCount ? ` / ${plannedWorkoutCount}` : ""}
                </Text>
              </View>
            );
          })}
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Tendencia del peso corporal</Text>
          {recentWeightMean !== null ? (
            <>
              <Text style={styles.analyticsMainValue}>
                {displayNumber(recentWeightMean)}{" "}
                <Text style={styles.metricUnit}>
                  {weightUnit} · media de {recentWeightMeasures.length}{" "}
                  mediciones
                </Text>
              </Text>
              <Text style={styles.metaText}>
                {weightTrend === null
                  ? "Registra al menos cuatro mediciones semanales para comparar dos tendencias."
                  : `Cambio de la media reciente frente a ${previousWeightMeasures.length} medición${previousWeightMeasures.length === 1 ? "" : "es"} anterior${previousWeightMeasures.length === 1 ? "" : "es"}: ${weightTrend > 0 ? "+" : ""}${displayNumber(weightTrend)} ${weightUnit}.`}
              </Text>
            </>
          ) : (
            <Text style={styles.bodyText}>
              Registra el peso corporal semanal para ver una tendencia
              suavizada.
            </Text>
          )}
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>
            Balance de volumen · esta semana
          </Text>
          <Text style={styles.metaText}>
            Separa la carga externa (peso × repeticiones) del trabajo a peso
            corporal, que no suma volumen de carga.
          </Text>
          <View style={styles.analyticsWeekRow}>
            <Text style={styles.exerciseName}>Carga externa</Text>
            <Text style={styles.analyticsWeekCount}>
              {displayNumber(weeklyExternalVolume, 0)} {weightUnit}·reps
            </Text>
          </View>
          <View style={styles.analyticsWeekRow}>
            <Text style={styles.exerciseName}>Series con carga</Text>
            <Text style={styles.analyticsWeekCount}>{weeklyWeightedSets}</Text>
          </View>
          <View style={styles.analyticsWeekRow}>
            <Text style={styles.exerciseName}>Series a peso corporal</Text>
            <Text style={styles.analyticsWeekCount}>
              {weeklyBodyweightSets}
            </Text>
          </View>
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>
            Volumen por grupo muscular · esta semana
          </Text>
          <Text style={styles.metaText}>
            Volumen = peso × repeticiones (solo carga externa). Cada ejercicio
            se atribuye a su grupo principal.
          </Text>
          {thisWeekMuscleVolume.length ? (
            thisWeekMuscleVolume.slice(0, 6).map((item) => (
              <View key={item.muscleGroup} style={styles.analyticsWeekRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exerciseName}>{item.muscleGroup}</Text>
                  <Text style={styles.metaText}>
                    {item.completedSets} series · {item.weightedSets} con carga
                    · {item.bodyweightSets} peso corporal
                  </Text>
                </View>
                <Text style={styles.analyticsWeekCount}>
                  {displayNumber(item.volume, 0)} {weightUnit}·reps
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.bodyText}>
              Completa una sesión con ejercicios de la biblioteca para ver el
              volumen semanal.
            </Text>
          )}
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Récords personales</Text>
          {personalRecords.length ? (
            personalRecords.slice(0, 8).map((record) => (
              <View key={record.exerciseName} style={styles.analyticsWeekRow}>
                <Text style={[styles.exerciseName, { flex: 1 }]}>
                  {record.exerciseName}
                </Text>
                <Text style={styles.analyticsWeekCount}>
                  {record.bestWeight === null
                    ? ""
                    : `Peso máx. ${displayNumber(record.bestWeight)} ${weightUnit}`}
                  {record.bestWeight !== null && record.bestReps !== null
                    ? " · "
                    : ""}
                  {record.bestReps === null
                    ? ""
                    : `Reps máx. ${record.bestReps}`}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.bodyText}>
              Completa sesiones con series registradas para detectar tus mejores
              valores.
            </Text>
          )}
        </Card>
        <SectionTitle
          title="Marcas registradas"
          action={presentationMode ? undefined : "+ Registrar"}
          onAction={
            presentationMode
              ? undefined
              : () => {
                  setPerformanceExercise("");
                  setPerformanceWeight("");
                  setPerformanceReps("");
                  setModal("performance");
                }
          }
        />
        {records.map((record) => (
          <Card key={record.id} style={styles.recordRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName}>{record.exerciseName}</Text>
              <Text style={styles.metaText}>
                {presentationMode
                  ? formatDate(record.date)
                  : `${formatDate(record.date)} · ${
                      record.source === "auto" ? "Detectada" : "Manual"
                    }`}
              </Text>
            </View>
            <Text style={styles.recordValue}>
              {record.weight > 0
                ? `${displayNumber(record.weight)} ${weightUnit} × ${record.reps}`
                : `${record.reps} reps`}
            </Text>
          </Card>
        ))}
        {records.length === 0 ? (
          <Text style={styles.bodyText}>
            Las nuevas marcas se detectarán automáticamente al terminar una
            sesión.
          </Text>
        ) : null}
      </>
    );
  }
}
