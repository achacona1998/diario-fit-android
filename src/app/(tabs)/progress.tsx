import { Card, SectionTitle, Field } from "../../components/ui";
import { useThemeStyles } from "../../hooks/useTheme";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import type {
  ExerciseProgressPoint,
  Measurement,
  WorkoutExercise,
} from "../../database";
import {
  MEASURE_FIELDS,
  buildStagnationHint,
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
    sessions,
    weeklyMuscleVolume,
    weeklySessionCounts,
    plannedWorkoutCount,
    exerciseLibrary,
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
  const { COLORS, styles } = useThemeStyles();
  const [muscleGroupFilter, setMuscleGroupFilter] = useState("");
  const selectProgressExercise = (name: string) => {
    setSelectedProgressExercise(name);
    const entry = exerciseLibrary.find(
      (item) =>
        item.name.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"),
    );
    const bodyweight = isBodyweightExercise({
      name,
      equipment: entry?.equipment,
      isBodyweight: entry?.isBodyweight,
    });
    const timed = isTimedExercise({ name });
    // Los ejercicios de peso corporal o por tiempo no tienen carga: sin peso/1RM.
    if (
      (progressMetric === "weight" || progressMetric === "1rm") &&
      (bodyweight || timed)
    ) {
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
    const muscleGroups = Array.from(
      new Set(weeklyMuscleVolume.map((item) => item.muscleGroup)),
    ).sort((a, b) => a.localeCompare(b, "es"));
    const activeMuscleGroup =
      muscleGroups.find(
        (group) =>
          group.toLocaleLowerCase("es") ===
          muscleGroupFilter.toLocaleLowerCase("es"),
      ) ||
      muscleGroups[0] ||
      "";
    const muscleWeeks = [...analysisWeeks].reverse();
    const muscleSeries = muscleWeeks.map((weekStart) => {
      const entry = weeklyMuscleVolume.find(
        (item) =>
          item.weekStart === weekStart &&
          item.muscleGroup === activeMuscleGroup,
      );
      return {
        weekStart,
        volume: entry?.volume ?? 0,
        bodyweightSets: entry?.bodyweightSets ?? 0,
      };
    });
    const muscleMaxVolume = Math.max(
      ...muscleSeries.map((item) => item.volume),
      0,
    );
    const muscleBars = muscleSeries.map((item) => ({
      ...item,
      height:
        muscleMaxVolume === 0 ? 17 : 17 + (item.volume / muscleMaxVolume) * 55,
    }));
    const muscleChartWidth = Math.max(muscleBars.length * 67, 250);
    const activeMuscleBodyweightSets = muscleSeries.reduce(
      (total, item) => total + item.bodyweightSets,
      0,
    );
    // Variación neutral (sin juicio bueno/malo) frente a la semana anterior.
    const previousWeekStart = analysisWeeks[1];
    const previousMuscleVolume = new Map(
      weeklyMuscleVolume
        .filter((item) => item.weekStart === previousWeekStart)
        .map((item) => [item.muscleGroup, item.volume]),
    );
    const muscleVariation = (group: string, volume: number): string => {
      const previous = previousMuscleVolume.get(group);
      if (previous === undefined || previous === 0) return "sin semana previa";
      const change = ((volume - previous) / previous) * 100;
      return `${change > 0 ? "+" : ""}${displayNumber(change, 0)}%`;
    };
    const timedExercise = isTimedExercise({ name: selectedProgressExercise });
    const selectedLibraryEntry = exerciseLibrary.find(
      (entry) =>
        entry.name.toLocaleLowerCase("es") ===
        selectedProgressExercise.toLocaleLowerCase("es"),
    );
    const bodyweightExercise = isBodyweightExercise({
      name: selectedProgressExercise,
      equipment: selectedLibraryEntry?.equipment,
      isBodyweight: selectedLibraryEntry?.isBodyweight,
    });
    const showsLoadMetrics = !bodyweightExercise && !timedExercise;
    const metricOptions: {
      key: ProgressMetric;
      label: string;
      unit: string;
    }[] = [
      { key: "weight", label: "Peso", unit: weightUnit },
      ...(showsLoadMetrics
        ? ([{ key: "1rm", label: "1RM est.", unit: weightUnit }] as {
            key: ProgressMetric;
            label: string;
            unit: string;
          }[])
        : []),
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
        : progressMetric === "1rm"
          ? point.best1rm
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
    // Geometría del gráfico: columnas de 62 px con 5 px de separación y 3 px de
    // margen. La capa SVG de tendencia comparte estas coordenadas.
    const chartWidth = Math.max(chartPoints.length * 67, 250);
    const chartPlotHeight = 76;
    const columnCenterX = (index: number) => 3 + index * 67 + 62 / 2;
    const valueToBarHeight = (value: number) =>
      maxValue === minValue
        ? 38
        : 17 + ((value - minValue) / (maxValue - minValue)) * 55;
    const valueToY = (value: number) =>
      Math.max(
        0,
        Math.min(chartPlotHeight, chartPlotHeight - valueToBarHeight(value)),
      );
    // Línea de tendencia por regresión lineal (mínimos cuadrados) sobre las sesiones.
    const trend = (() => {
      if (chartPoints.length < 2) return null;
      const count = chartPoints.length;
      const meanX = (count - 1) / 2;
      const meanY = values.reduce((sum, value) => sum + value, 0) / count;
      let numerator = 0;
      let denominator = 0;
      chartPoints.forEach((item, index) => {
        numerator += (index - meanX) * (item.value - meanY);
        denominator += (index - meanX) ** 2;
      });
      if (denominator === 0) return null;
      const slope = numerator / denominator;
      const intercept = meanY - slope * meanX;
      return {
        slope,
        startY: valueToY(intercept),
        endY: valueToY(slope * (count - 1) + intercept),
      };
    })();
    // Señales de estancamiento: reutiliza la heurística de sobrecarga sobre el
    // último registro de cada ejercicio para sugerir una descarga (deload).
    const stagnationSignals = (() => {
      const completed = sessions
        .filter((session) => session.status === "completed")
        .sort((left, right) => right.date.localeCompare(left.date));
      if (completed.length < 3) return [] as { name: string; hint: string }[];
      const seen = new Map<string, WorkoutExercise>();
      completed.forEach((session) => {
        session.exercises.forEach((exercise) => {
          const key =
            exercise.libraryExerciseId ??
            exercise.name.trim().toLocaleLowerCase("es");
          if (!seen.has(key)) seen.set(key, exercise);
        });
      });
      const signals: { name: string; hint: string }[] = [];
      seen.forEach((exercise) => {
        const hint = buildStagnationHint({
          exercise,
          sessions: completed,
          weightUnit,
        });
        if (hint) signals.push({ name: exercise.name, hint });
      });
      return signals;
    })();
    // Heatmap de constancia: 12 semanas (7 días por columna) con sesiones
    // completadas por día.
    const heatmapWeeks = 12;
    const heatmap = (() => {
      const countByDate = new Map<string, number>();
      sessions
        .filter((session) => session.status === "completed")
        .forEach((session) => {
          const key = session.date.slice(0, 10);
          countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
        });
      const base = new Date(`${currentWeekStart}T12:00:00`);
      const weeks = Array.from({ length: heatmapWeeks }, (_, weekIndex) => {
        const weekStart = new Date(base);
        weekStart.setDate(base.getDate() - (heatmapWeeks - 1 - weekIndex) * 7);
        const days = Array.from({ length: 7 }, (_, dayIndex) => {
          const date = new Date(weekStart);
          date.setDate(weekStart.getDate() + dayIndex);
          const key = localDateString(date);
          return { date: key, count: countByDate.get(key) ?? 0 };
        });
        return { key: localDateString(weekStart), days };
      });
      const trainedDays = weeks.reduce(
        (sum, week) => sum + week.days.filter((day) => day.count > 0).length,
        0,
      );
      return { weeks, trainedDays };
    })();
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
                    <View style={[styles.progressChart, { width: chartWidth }]}>
                      <View style={styles.progressChartValuesRow}>
                        {chartPoints.map(({ point, value }) => (
                          <Text
                            key={point.sessionId}
                            style={styles.progressChartValue}>
                            {displayNumber(
                              value,
                              progressMetric === "reps" ? 0 : 1,
                            )}
                          </Text>
                        ))}
                      </View>
                      <View style={styles.progressChartPlot}>
                        {chartPoints.map(({ point, value }) => (
                          <View
                            key={point.sessionId}
                            style={styles.progressChartColumn}>
                            <View
                              style={[
                                styles.progressChartBar,
                                { height: valueToBarHeight(value) },
                                point.sessionId ===
                                  latestPoint.point.sessionId &&
                                  styles.progressChartBarCurrent,
                              ]}
                            />
                          </View>
                        ))}
                        <Svg
                          pointerEvents="none"
                          style={styles.progressChartTrend}
                          width={chartWidth}
                          height={chartPlotHeight}>
                          {trend ? (
                            <Line
                              x1={columnCenterX(0)}
                              y1={trend.startY}
                              x2={columnCenterX(chartPoints.length - 1)}
                              y2={trend.endY}
                              stroke={COLORS.green}
                              strokeWidth={2}
                              strokeDasharray="5 4"
                            />
                          ) : null}
                          {chartPoints.map(({ point, value }, index) => (
                            <Circle
                              key={point.sessionId}
                              cx={columnCenterX(index)}
                              cy={valueToY(value)}
                              r={2.5}
                              fill={COLORS.green}
                            />
                          ))}
                        </Svg>
                      </View>
                      <View style={styles.progressChartDatesRow}>
                        {chartPoints.map(({ point }) => (
                          <Text
                            key={point.sessionId}
                            style={styles.progressChartDate}>
                            {formatDate(point.date, {
                              day: "numeric",
                              month: "short",
                            })}
                          </Text>
                        ))}
                      </View>
                    </View>
                  </ScrollView>
                  <Text style={styles.chartCaption}>
                    {chartPoints.length}{" "}
                    {chartPoints.length === 1
                      ? "sesión registrada"
                      : "sesiones registradas"}{" "}
                    · {metric.label.toLocaleLowerCase("es")} · {metric.unit}
                  </Text>
                  {trend ? (
                    <Text style={styles.chartCaption}>
                      Tendencia: {trend.slope > 0 ? "+" : ""}
                      {displayNumber(
                        trend.slope,
                        progressMetric === "reps" ? 1 : 2,
                      )}{" "}
                      {metric.unit} por sesión
                    </Text>
                  ) : null}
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
          <Text style={styles.sectionTitle}>
            Constancia · últimas {heatmapWeeks} semanas
          </Text>
          <Text style={styles.metaText}>
            {heatmap.trainedDays}{" "}
            {heatmap.trainedDays === 1
              ? "día con entrenamiento registrado"
              : "días con entrenamiento registrado"}
            . Cada columna es una semana; cada fila, un día.
          </Text>
          <View style={styles.heatmapGrid}>
            {heatmap.weeks.map((week) => (
              <View key={week.key} style={styles.heatmapColumn}>
                {week.days.map((day) => (
                  <View
                    key={day.date}
                    style={[
                      styles.heatmapCell,
                      day.count === 1 && styles.heatmapCellLow,
                      day.count === 2 && styles.heatmapCellMid,
                      day.count >= 3 && styles.heatmapCellHigh,
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
          <View style={styles.heatmapLegend}>
            <Text style={styles.chartCaption}>Menos</Text>
            <View style={styles.heatmapCell} />
            <View style={[styles.heatmapCell, styles.heatmapCellLow]} />
            <View style={[styles.heatmapCell, styles.heatmapCellMid]} />
            <View style={[styles.heatmapCell, styles.heatmapCellHigh]} />
            <Text style={styles.chartCaption}>Más</Text>
          </View>
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Señales de estancamiento</Text>
          {stagnationSignals.length ? (
            <>
              <Text
                style={
                  stagnationSignals.length >= 3
                    ? styles.stagnationText
                    : styles.metaText
                }>
                {stagnationSignals.length >= 3
                  ? `Detectamos ${stagnationSignals.length} ejercicios sin superar tu mejor marca. Considera una semana de descarga (deload): reduce el volumen o la carga cerca del 40% y vuelve a progresar.`
                  : `${stagnationSignals.length} ejercicio${stagnationSignals.length === 1 ? "" : "s"} sin superar tu mejor marca en las últimas sesiones.`}
              </Text>
              {stagnationSignals.map((signal) => (
                <View key={signal.name} style={styles.stagnationRow}>
                  <Text style={styles.exerciseName}>{signal.name}</Text>
                  <Text style={styles.metaText}>{signal.hint}</Text>
                </View>
              ))}
            </>
          ) : (
            <Text style={styles.bodyText}>
              Tus mejores marcas siguen subiendo. Sin señales de estancamiento
              por ahora.
            </Text>
          )}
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
                  <Text style={styles.metaText}>
                    vs. semana anterior:{" "}
                    {muscleVariation(item.muscleGroup, item.volume)}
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
          <Text style={styles.sectionTitle}>
            Volumen semanal por grupo muscular
          </Text>
          <Text style={styles.metaText}>
            Volumen = peso × repeticiones (solo carga externa). Elige un grupo
            para ver su evolución en las últimas 8 semanas.
          </Text>
          {muscleGroups.length ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.progressChipScroll}>
                {muscleGroups.map((group) => {
                  const selected = group === activeMuscleGroup;
                  return (
                    <Pressable
                      key={group}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Ver volumen de ${group}`}
                      onPress={() => setMuscleGroupFilter(group)}
                      style={[
                        styles.progressChip,
                        selected && styles.progressChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.progressChipText,
                          selected && styles.progressChipTextSelected,
                        ]}>
                        {group}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View
                  style={[styles.progressChart, { width: muscleChartWidth }]}>
                  <View style={styles.progressChartValuesRow}>
                    {muscleBars.map((item) => (
                      <Text
                        key={item.weekStart}
                        style={styles.progressChartValue}>
                        {displayNumber(item.volume, 0)}
                      </Text>
                    ))}
                  </View>
                  <View style={styles.progressChartPlot}>
                    {muscleBars.map((item) => (
                      <View
                        key={item.weekStart}
                        style={styles.progressChartColumn}>
                        <View
                          style={[
                            styles.progressChartBar,
                            { height: item.height },
                            item.weekStart === currentWeekStart &&
                              styles.progressChartBarCurrent,
                          ]}
                        />
                      </View>
                    ))}
                  </View>
                  <View style={styles.progressChartDatesRow}>
                    {muscleBars.map((item) => (
                      <Text
                        key={item.weekStart}
                        style={styles.progressChartDate}>
                        {formatDate(item.weekStart, {
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                    ))}
                  </View>
                </View>
              </ScrollView>
              <Text style={styles.chartCaption}>
                {activeMuscleGroup} · {weightUnit}·reps de carga externa ·{" "}
                {activeMuscleBodyweightSets}{" "}
                {activeMuscleBodyweightSets === 1
                  ? "serie a peso corporal"
                  : "series a peso corporal"}{" "}
                (no suman volumen)
              </Text>
            </>
          ) : (
            <Text style={styles.bodyText}>
              Completa una sesión con ejercicios de la biblioteca para ver el
              volumen por grupo muscular.
            </Text>
          )}
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Récords personales</Text>
          {personalRecords.length ? (
            personalRecords.slice(0, 8).map((record) => (
              <View key={record.exerciseName} style={styles.analyticsWeekRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exerciseName}>{record.exerciseName}</Text>
                  {record.best1rm !== null && record.best1rmDate ? (
                    <Text style={styles.metaText}>
                      Récord el {formatDate(record.best1rmDate)}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.analyticsWeekCount}>
                  {[
                    record.bestWeight === null
                      ? null
                      : `Peso máx. ${displayNumber(record.bestWeight)} ${weightUnit}`,
                    record.best1rm === null
                      ? null
                      : `1RM ${displayNumber(record.best1rm)} ${weightUnit}`,
                    record.bestReps === null
                      ? null
                      : `Reps máx. ${record.bestReps}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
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
