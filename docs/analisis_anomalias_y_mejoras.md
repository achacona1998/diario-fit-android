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

2. **Ejercicios isométricos sin campo de tiempo.** La "Plancha" (isométrica) usa `reps` como proxy de la duración. No existe un campo de `segundos`/`tiempo`, lo que hace ambiguo el progreso isométrico (no se puede distinguir "30 reps" de "30 segundos").
   - _Impacto_: métricas de progreso de ejercicios isométricos poco fiables.

### 3.2 Severidad media

3. ~~**Modal de ejercicio siempre pide "Peso sugerido (opc.)".**~~ **RESUELTO (Fase A).** En `src/components/WorkoutModal.tsx` el campo ahora se oculta cuando el ejercicio es de peso corporal (detectado por nombre + equipo de biblioteca).

4. ~~**Placeholder de nombre en el home.**~~ **RESUELTO (Fase A).** `src/app/(tabs)/index.tsx` ahora muestra `Hola.` cuando no hay nombre y `Hola, {nombre}.` en caso contrario (se eliminó el "Ariel" por defecto).

5. **Warning de linter preexistente** en `src/context/WorkoutContext.tsx` (línea 506): `React Hook useEffect has a missing dependency: 'refresh'`.
   - _Impacto_: riesgo de stale closures; no introducido por esta corrección (verificado con `git stash`).

### 3.3 Severidad baja / observaciones

6. **Volumen del home = 0 en sesiones de peso corporal.** Coherente con no contar carga externa, pero puede confundir a primera vista. Convendría etiquetarlo explícitamente (p. ej. "Volumen de carga externa" + contador de series de peso corporal).
7. **Modo presentación** ya existe (5 taps en versión) pero no cubre el bloque de récords de peso corporal con el nuevo etiquetado; verificar paridad.
8. **Backups**: el export/import JSON opera sobre las tablas crudas, por lo que las series sin peso (`weight = NULL`) se restauran fielmente. Sin anomalía detectada.

---

## 4. Mejoras y funcionalidades propuestas

### Fase A — Consistencia de peso corporal (rápida) — IMPLEMENTADA

- **A1.** ✅ `isBodyweightExercise` ampliado con patrones de peso corporal por nombre y equipo (dominadas, fondos, flexiones, planchas, abdominales, remo invertido…) y exclusiones de resistencia/asistencia. _(Sin migración de esquema; el campo explícito `isBodyweight` en biblioteca queda como mejora futura.)_
- **A2.** ✅ `WorkoutModal` oculta el campo "Peso sugerido" cuando el ejercicio es de peso corporal.
- **A3.** ✅ Saludo neutro en el home (`Hola.` / `Hola, {nombre}.`).

### Fase B — Ejercicios isométricos y por tiempo

- **B1.** Añadir modalidad **"por tiempo"** al modelo de serie (segundos) para planchas, colgados, etc., sin romper compatibilidad (reutilizar `reps` como "unidades" con unidad configurable, o un campo `durationSeconds`).
- **B2.** Gráficas de progreso específicas para isométricos (tiempo vs. sesión).

### Fase C — Analítica de sobrecarga progresiva (roadmap Fase 10)

- **C1.** Sugerencia de progresión **por reps y por dificultad** para peso corporal (ya iniciada en `buildProgressionSuggestion`): proponer subir reps dentro del rango o pasar a una variante más difícil.
- **C2.** Mapa de calor de grupos musculares por volumen de carga **y** conteo de series (separar claramente carga externa de trabajo corporal).
- **C3.** Detección de estancamiento (meseta) e indicadores de deload.

### Fase D — UX y visualización

- **D1.** Panel "Volumen: carga externa vs. peso corporal" para transparencia de datos.
- **D2.** Filtro de métrica "Reps" por defecto en ejercicios de peso corporal en la pantalla de Progreso.
- **D3.** Badge visual de "Peso corporal" en las tarjetas de ejercicio.

---

## 5. Estado de calidad

- `npx tsc --noEmit`: **0 errores**.
- `npx expo lint`: **0 errores**, 1 warning preexistente (`WorkoutContext.tsx:506`).
- Sin cambios de esquema de base de datos ⇒ sin migraciones ni riesgo de pérdida de datos.
- Paridad de datos asegurada entre lógica (`database.ts`/`WorkoutContext.tsx`), UI (workout/sessions/progress/index), exportaciones (CSV mantiene la columna "Peso" vacía para peso corporal; PDF ahora incluye `N reps`).
