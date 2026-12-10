# Plan de Mejoras: Edición de Sesiones, Auditoría, Analítica y Modularización

## 1. Contexto y estado actual

El proyecto ya completó las fases A–D del análisis de anomalías, la fase E (campo
explícito `isBodyweight`, schema v6), la fase F (warning de lint) y la fase G
(analítica: 1RM, tendencia, deload y heatmap en G-1; series de calentamiento y drop
sets con schema v7 en G-2).

Estado de partida relevante:

- `audit_logs` es una tabla append-only (triggers que rechazan `UPDATE`/`DELETE`) que
  registra cambios de **peso y repeticiones** de series de sesiones completadas, con
  instantánea de contexto (sesión, ejercicio, número de serie, fecha).
- `updateWorkoutSet` es la única vía de escritura de una serie y ya audita cambios de
  peso/reps, pero **no audita RIR ni tipo de serie**.
- El historial ([sessions.tsx](file:///d:/Proyectos%20Portafolio/1-%20Produccion/Diario%20Fit/android-app/src/app/(tabs)/sessions.tsx))
  solo permite **borrar** sesiones; muestra el detalle con un `Alert` nativo. No hay
  edición de sesiones completadas.
- Los `audit_logs` **no se exponen** en ninguna pantalla.
- [progress.tsx](file:///d:/Proyectos%20Portafolio/1-%20Produccion/Diario%20Fit/android-app/src/app/(tabs)/progress.tsx)
  muestra "Récords personales" (top 8) y "Volumen semanal" (top 6 grupos musculares,
  solo texto).
- [WorkoutContext.tsx](file:///d:/Proyectos%20Portafolio/1-%20Produccion/Diario%20Fit/android-app/src/context/WorkoutContext.tsx)
  concentra ~2.100 líneas, ~100 `useState` y ~180 campos en el objeto retornado.

## 2. Principios

- Offline-first: los datos y cálculos permanecen en el dispositivo.
- Auditoría **fiel y completa**: al habilitar edición de sesiones se debe registrar
  cualquier campo editable (peso, reps, RIR y tipo de serie), no solo peso/reps.
- La UI solo renderiza; la lógica vive en `database.ts` y `WorkoutContext`.
- Migraciones de esquema **no destructivas** y compatibilidad de backups hacia atrás.
- Cero errores de TypeScript y cero advertencias de lint antes de cada commit.
- Un commit por fase/subfase con formato **Problema / Causa / Solución**.

## 3. Orden de ejecución recomendado

**Fase H → Fase I → Fase J.** La modularización (J) toca todos los dominios, por lo que
se hace al final para evitar conflictos con los cambios funcionales de H e I.

---

## Fase H — Edición de sesiones completadas y visor de auditoría

### H-1 · Extensión del registro de auditoría (schema v8)

**Problema:** al editar una sesión finalizada solo se auditan peso y reps; los cambios
de RIR y tipo de serie pasarían sin rastro.

**Solución:**

- `audit_logs` añade 4 columnas: `previous_rir`, `new_rir` (INTEGER, nullable),
  `previous_set_type`, `new_set_type` (TEXT, nullable).
- `CURRENT_SCHEMA` 7 → 8; migración no destructiva:
  `ALTER TABLE audit_logs ADD COLUMN ...` dentro de `db.withTransactionAsync`.
- `BACKUP_VERSION` 7 → 8; `BACKUP_TABLES.audit_logs` incluye las 4 columnas nuevas.
  En `importDatabaseBackup`, para `audit_logs` con `backup.version < 8` se recortan las
  4 últimas columnas (compatibilidad con copias antiguas).
- `updateWorkoutSet` amplía la detección de cambios a RIR y `set_type`; inserta en
  `audit_logs` cuando cambie cualquiera de los campos auditables y la sesión esté
  `completed`.
- Nuevo tipo `AuditLogEntry` y consulta `listAuditLogs(sessionId?: string)` en
  `database.ts` (orden por `sequence`).

**Verificación:** `tsc --noEmit`, `expo lint`; importar una copia v7 y comprobar que se
restaura sin las columnas nuevas.

### H-2 · Editor de sesión completada

- `SessionCard` gana una acción "Editar" (oculta en `presentationMode`).
- Nuevo modal `SessionEditor` (reutiliza el patrón de modales y `WorkoutModal.tsx`)
  que lista los ejercicios y sus series con campos editables: peso, reps, RIR y tipo
  de serie. En ejercicios de peso corporal el peso se oculta; en isométricos las reps
  se etiquetan como segundos (regla ya existente).
- El guardado usa `updateWorkoutSet` (por lo que la auditoría queda registrada). Se
  muestra un aviso: "Los cambios en sesiones finalizadas quedan registrados en la
  auditoría."
- Autoscroll al enfocar campos (convención del proyecto) y botón de cierre en la
  esquina.

**Verificación:** editar una sesión completada, confirmar persistencia y que aparece el
registro correspondiente en `audit_logs`.

### H-3 · Visor de auditoría en Ajustes

- Sección "Auditoría de cambios" en [settings.tsx](file:///d:/Proyectos%20Portafolio/1-%20Produccion/Diario%20Fit/android-app/src/app/settings.tsx)
  (oculta en `presentationMode`).
- Lista los registros de `listAuditLogs` agrupados por sesión: fecha del cambio,
  ejercicio, número de serie y "anterior → nuevo" por campo afectado.
- Límite de registros recientes (p. ej. 50) con nota de que la tabla es append-only.

**Verificación:** tras editar en H-2, los cambios aparecen con valores anterior y nuevo.

---

## Fase I — Analítica ampliada en Progreso

### I-1 · Récords personales ampliados

- Extender `listPersonalRecords` para incluir `best1rm` (Epley) y la fecha en que se
  logró cada récord, manteniendo la exclusión de series de calentamiento.
- En la tarjeta "Récords personales" mostrar: peso máx., reps máx. y 1RM estimado con
  `displayNumber` y unidades explícitas.

### I-2 · Volumen semanal por grupo muscular (gráfica)

- Reutilizar la geometría de barras del gráfico de progreso para dibujar el volumen por
  semana de cada grupo muscular, con selector de grupo (o los principales).
- Mantener el desglose carga externa / peso corporal ya existente.

### I-3 · (Opcional) Comparativa semana vs. semana anterior

- Mostrar la variación porcentual de volumen por grupo muscular frente a la semana
  previa, de forma neutral (sin interpretar como bueno/malo).

**Verificación:** `tsc --noEmit`, `expo lint`; comprobar con datos reales que los
récords y el volumen coinciden con las sesiones.

---

## Fase J — Modularización de `WorkoutContext`

**Objetivo:** reducir `WorkoutContext.tsx` a un proveedor delgado que compone hooks de
dominio, **sin cambiar la superficie de `useWorkout()`** para no tocar las pantallas.

Estructura propuesta (en `src/context/` o `src/hooks/`):

- `useWorkoutData` — carga inicial, `refresh`, sesiones, rutinas, biblioteca, medidas,
  analítica.
- `useSessionEditor` — sesión activa, series, temporizador, guardado de contexto.
- `useRoutineEditor` — editor de rutinas y grupos (supersets/circuitos).
- `useExerciseLibrary` — biblioteca y formulario de ejercicios.
- `useAnalytics` — progreso por ejercicio, rangos y métricas.
- `useBackups` — exportar/importar (JSON, cifrado, CSV, PDF).
- `useSettingsAndProfile` — ajustes, perfil, onboarding, modo presentación.
- `useToast` — notificaciones y deshacer.

Pasos: extraer por dominio de forma incremental, verificando `tsc`/`lint` en cada paso,
hasta que `WorkoutContext.tsx` solo componga y provea el mismo objeto de contexto.

**Riesgo:** alto (afecta a todos los flujos). Se ejecuta al final y de forma incremental.

---

## 4. Metodología de ejecución

- Aprobación explícita del usuario antes de iniciar cada fase.
- Al terminar cada fase/subfase: pausa, revisión (Lint/TS en verde), `git commit`
  semántico con Problema / Causa / Solución, y confirmación antes de continuar.
- Ninguna fase se da por concluida si quedan errores de TypeScript o advertencias de
  lint.
