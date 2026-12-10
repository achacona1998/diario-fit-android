# Análisis de Anomalías y Mejoras — Diario Fit

> Fecha: 2026-12-10
> Alcance: corrección de series sin peso (peso corporal) + auditoría funcional de la app.
> Estado: corrección implementada y verificada (`npx tsc --noEmit` sin errores, `npx expo lint` 0 errores / 1 warning preexistente).

---

## 1. Resumen ejecutivo

Se corrigió el fallo por el cual los ejercicios que **no llevan peso** (peso corporal) seguían exigiendo el campo "Peso" al guardar/completar la serie, y además su información **desaparecía de toda la capa analítica** (progreso, récords, volumen, "última vez", exportaciones).

La corrección se hizo **sin cambiar el esquema de base de datos**: se relajaron los filtros y se añadió la lógica de repeticiones para ejercicios sin carga externa, tanto en la capa de datos (`database.ts`), como en la lógica de negocio (`WorkoutContext.tsx`, `utils/workout.ts`) y en la UI (WorkoutParts, workout, sessions, progress, index).

---

## 2. Corrección aplicada: series sin peso (peso corporal)

### 2.1 Causa raíz

El soporte de "peso corporal" estaba a medio implementar:

- `SetLine` (`src/components/WorkoutParts.tsx`) recibía la prop `bodyweight` para **ocultar** el campo de peso, pero esa prop nunca se conectaba ni se validaba.
- `completeSet` (`src/context/WorkoutContext.tsx`) exigía `set.weight !== null` **siempre**, mostrando "Registra el peso y las repeticiones…".
- La capa analítica (`listExerciseProgress`, `listPersonalRecords`, `listWeeklyMuscleVolume`, `finishSession`, `bestSet`, `buildProgressionSuggestion`) filtraba sistemáticamente con `weight IS NOT NULL`, de modo que los ejercicios de peso corporal **no generaban datos** en estadísticas.

### 2.2 Detección de peso corporal

Se robusteció `isBodyweightExercise` en `src/utils/workout.ts`:

- Solo marca como peso corporal si el texto (equipo + nombre) contiene `peso corporal`, `peso propio` o `bodyweight`.
- Evita falsos positivos como **"Elevación de talones"** (equipo _"Máquina o peso corporal"_), que **sí** admite carga externa, descartándolo al detectar términos como `barra`, `mancuerna`, `máquina`, `polea`, `rack`, `disco`, `kettlebell`, `banda`, `elástic`.

### 2.3 Cambios por archivo

| Archivo                           | Cambio                                                                                                                                                                                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/context/WorkoutContext.tsx`  | `completeSet` ahora solo exige reps cuando el ejercicio es de peso corporal; mensaje diferenciado. Import de `isBodyweightExercise`.                                                                                                                                |
| `src/components/WorkoutParts.tsx` | `SetLine` usa realmente `bodyweight`: fuerza `weight: null` y oculta el campo de peso. `SessionCard` muestra reps cuando no hay peso.                                                                                                                               |
| `src/app/(tabs)/workout.tsx`      | Filtra "última vez" según peso corporal y formatea la fila sin peso; pasa `bodyweight` a `SetLine`.                                                                                                                                                                 |
| `src/app/(tabs)/sessions.tsx`     | El detalle de sesión muestra series sin peso como `N reps · RIR`.                                                                                                                                                                                                   |
| `src/database.ts`                 | `ExerciseProgressPoint.volume` → `number \| null`. `listExerciseProgress`, `listPersonalRecords`, `listWeeklyMuscleVolume` dejan de exigir peso. `finishSession` detecta PRs por reps en ejercicios de peso corporal (guardados con `weight = 0`, `type = 'reps'`). |
| `src/utils/workout.ts`            | `buildProgressionSuggestion` contempla series sin peso y evita el texto "— kg" (usa "la misma carga (peso corporal)"). El resumen semanal describe el récord de peso corporal como `N reps (peso corporal)`.                                                        |
| `src/app/(tabs)/progress.tsx`     | El listado de récords muestra `N reps` cuando el peso es 0.                                                                                                                                                                                                         |
| `src/app/(tabs)/index.tsx`        | El bloque de "último récord" del inicio muestra `N reps` cuando el peso es 0.                                                                                                                                                                                       |
| `src/context/WorkoutContext.tsx`  | El informe PDF incluye series sin peso como `N reps` (antes las omitía).                                                                                                                                                                                            |

### 2.4 Decisiones de diseño (sin migración de esquema)

- **Récords de peso corporal**: se reutiliza la tabla `performance_records` con `weight = 0` y `type = 'reps'`. Esto evita una migración y mantiene la trazabilidad (el récord es "por repeticiones"). El umbral exige tener una sesión previa con reps registradas (`previousReps > 0`), igual que la lógica de récords por peso.
- **Volumen de peso corporal**: por definición física, el volumen externo es `peso × reps`; sin carga externa el aporte es 0. El home y el volumen muscular semanal se mantienen coherentes (cuentan las series completadas, pero suman 0 al volumen de carga). Documentado como comportamiento intencional.

---

## 3. Anomalías detectadas

### 3.1 Severidad alta

1. ~~**Detección heurística incompleta de peso corporal.**~~ **RESUELTO (Fase A).** `isBodyweightExercise` ahora reconoce ejercicios intrínsecos por nombre (dominadas, fondos, flexiones, planchas, abdominales, remo invertido, etc.) además del equipo declarado, descartando variantes con máquina/lastre/asistencia. Ejemplos corregidos: **"Dominadas"** (equipo _"Barra de dominadas"_) y **"Fondos"**.
   - _Nota_: seguía sin requerir migración de esquema; si se desea una precisión del 100 % (sin heurística), en el futuro convendría un campo explícito `isBodyweight` en la biblioteca (requeriría subir `CURRENT_SCHEMA`).

2. ~~**Ejercicios isométricos sin campo de tiempo.**~~ **RESUELTO (Fase B).** Se añadió `isTimedExercise` (plancha, plank, isométrico, hollow hold, wall sit, colgado, dead hang, static hold, copenhagen) y una unidad configurable en la captura: el campo de la serie se rotula **SEG** para estos ejercicios, y en sesiones y progreso se muestran `N seg` y la métrica **Tiempo** (sin migración: los segundos se registran en la columna `reps`).

### 3.2 Severidad media

3. ~~**Modal de ejercicio siempre pide "Peso sugerido (opc.)".**~~ **RESUELTO (Fase A).** En `src/components/WorkoutModal.tsx` el campo ahora se oculta cuando el ejercicio es de peso corporal (detectado por nombre + equipo de biblioteca).

4. ~~**Placeholder de nombre en el home.**~~ **RESUELTO (Fase A).** `src/app/(tabs)/index.tsx` ahora muestra `Hola.` cuando no hay nombre y `Hola, {nombre}.` en caso contrario (se eliminó el "Ariel" por defecto).

5. **Warning de linter preexistente** en `src/context/WorkoutContext.tsx` (línea 506): `React Hook useEffect has a missing dependency: 'refresh'`.
   - _Impacto_: riesgo de stale closures; no introducido por esta corrección (verificado con `git stash`).

### 3.3 Severidad baja / observaciones

6. ~~**Volumen del home = 0 en sesiones de peso corporal.**~~ **RESUELTO (Fase D).** El home ahora rotula la métrica como **"Volumen de carga externa"** (`kg × reps · sin peso corporal`) y la pantalla de Progreso añade un panel **"Balance de volumen"** que compara la carga externa con el conteo de series a peso corporal, eliminando la ambigüedad.
7. **Modo presentación** ya existe (5 taps en versión) pero no cubre el bloque de récords de peso corporal con el nuevo etiquetado; verificar paridad.
8. **Backups**: el export/import JSON opera sobre las tablas crudas, por lo que las series sin peso (`weight = NULL`) se restauran fielmente. Sin anomalía detectada.

---

## 4. Mejoras y funcionalidades propuestas

### Fase A — Consistencia de peso corporal (rápida) — IMPLEMENTADA

- **A1.** ✅ `isBodyweightExercise` ampliado con patrones de peso corporal por nombre y equipo (dominadas, fondos, flexiones, planchas, abdominales, remo invertido…) y exclusiones de resistencia/asistencia. _(Sin migración de esquema; el campo explícito `isBodyweight` en biblioteca queda como mejora futura.)_
- **A2.** ✅ `WorkoutModal` oculta el campo "Peso sugerido" cuando el ejercicio es de peso corporal.
- **A3.** ✅ Saludo neutro en el home (`Hola.` / `Hola, {nombre}.`).

### Fase B — Ejercicios isométricos y por tiempo — IMPLEMENTADA

- **B1.** ✅ Helper `isTimedExercise` + prop `timed` en `SetLine`: el campo se rotula **SEG** y se muestran `N seg` en la pantalla de entrenamiento, el detalle de sesión y el resumen semanal. Los segundos se registran en la columna `reps` (unidad configurable, sin migración).
- **B2.** ✅ La métrica de progreso pasa a **"Tiempo" (seg)** para ejercicios por tiempo, reutilizando el gráfico de barras por sesión.

### Fase C — Analítica de sobrecarga progresiva (roadmap Fase 10) — IMPLEMENTADA

- **C1.** ✅ `buildProgressionSuggestion` fija un objetivo concreto para peso corporal (`maxReps + 2` reps o segundos) e invita a una variante más difícil.
- **C2.** ✅ `listWeeklyMuscleVolume` y `WeeklyMuscleVolume` exponen `weightedSets` y `bodyweightSets`; la tarjeta de volumen muscular muestra el desglose de carga externa vs. peso corporal.
- **C3.** ✅ Nuevo `buildStagnationHint`: detecta **meseta** (tres sesiones sin superar la mejor marca) y **señal de fatiga/deload** (mejor marca en descenso), mostrado junto a la sugerencia en la pantalla de entrenamiento.

### Fase D — UX y visualización — IMPLEMENTADA

- **D1.** ✅ Panel **"Balance de volumen"** (carga externa y series con/sin carga) y etiqueta del home aclarada como "Volumen de carga externa".
- **D2.** ✅ Al seleccionar un ejercicio de peso corporal, la métrica de progreso cambia a **Repeticiones** por defecto.
- **D3.** ✅ Badge **"Peso corporal" / "Por tiempo"** en las tarjetas de ejercicio.

---

## 5. Estado de calidad

- `npx tsc --noEmit`: **0 errores** (verificado tras cada fase).
- `npx expo lint`: **0 errores**, 1 warning preexistente (`WorkoutContext.tsx:506`).
- Sin cambios de esquema de base de datos ⇒ sin migraciones ni riesgo de pérdida de datos (todas las fases).
- Paridad de datos asegurada entre lógica (`database.ts`/`WorkoutContext.tsx`), UI (workout/sessions/progress/index), exportaciones (CSV mantiene la columna "Peso" vacía para peso corporal; PDF ahora incluye `N reps`).
- Commits por fase: Fase B (`e34f67c`), Fase C (`e9a565f`), Fase D (`32d932b`).
