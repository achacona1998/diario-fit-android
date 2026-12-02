# Plan de Desarrollo: Diario Fit (Fases 6 a 10)

Este documento detalla el "roadmap" de evolución para la aplicación Diario Fit, enfocado en escalabilidad, fidelidad de datos y herramientas avanzadas de presentación, manteniendo el diseño de Glassmorfismo y el cumplimiento estricto de las reglas del usuario.

---

## Fase 6: Arquitectura y Modularización (Deuda Técnica)
**Objetivo:** Desacoplar la aplicación de un solo archivo monolítico (`App.tsx`) para asegurar escalabilidad y cumplir con los estándares modernos de React Native/Expo.

**Tareas principales:**
1. **Migración a Expo Router:** 
   - Reemplazar la navegación basada en estados (`screen === "Inicio"`) por el enrutamiento basado en archivos (`src/app/`).
   - Implementar Layouts (`_layout.tsx`) para gestionar el menú de navegación inferior.
2. **Refactorización de Componentes:**
   - Crear el directorio `src/components/` (ej. `Card`, `SectionTitle`, `Field`).
   - Mover modales a componentes aislados o rutas tipo "modal" de Expo Router.
3. **Gestión de Estados y Hooks:**
   - Extraer la lógica de base de datos y temporizadores a hooks personalizados (`src/hooks/useWorkout.ts`, `src/hooks/useDatabase.ts`).
4. **Validación:** 
   - Asegurar que la UI mantenga el diseño *Glassmorphism* sin alteraciones visuales tras la migración.

---

## Fase 7: Sistema de Backups Inmutables y Auditoría
**Objetivo:** Garantizar la seguridad, exportabilidad y fidelidad absoluta de la información ("Absolute Linear Displacement").

**Tareas principales:**
1. **Exportación e Importación:**
   - Desarrollar una herramienta en Ajustes para exportar toda la base de datos local (SQLite) a un archivo `.json` o binario.
   - Crear el flujo de importación asegurando que los IDs, fechas y métricas se restauren con **0% de alteración estadística**.
2. **Registro de Modificaciones (Audit Log):**
   - Añadir una tabla oculta en SQLite (`audit_logs`) que registre los ajustes manuales de pesos o repeticiones en sesiones pasadas, preservando la línea cronológica original.
3. **Validación:**
   - Pruebas exhaustivas de exportar -> borrar datos -> importar -> verificar paridad exacta.

---

## Fase 8: "Presentation Mode" (Modo Seguro / Demo)
**Objetivo:** Crear un entorno seguro para mostrar la app a terceros, ocultando opciones sensibles de edición.

**Tareas principales:**
1. **Activación Oculta:**
   - Implementar un "huevo de pascua" (ej. presionar 5 veces la versión de la app en Ajustes) para alternar el modo.
2. **Bloqueo de Interfaz:**
   - Cuando esté activo, ocultar botones de "Eliminar Rutina", "Editar Sesión Pasada" y registros de auditoría.
   - Ocultar marcas visuales que evidencien que un dato fue introducido manualmente fuera de tiempo.
3. **Validación:**
   - Asegurar que el estado del modo presentación se mantenga en memoria local (AsyncStorage o SQLite) temporalmente.

---

## Fase 9: Temporizador en Segundo Plano y Notificaciones
**Objetivo:** Mejorar la UX durante el entrenamiento, asegurando que el temporizador de descanso sobreviva si el usuario minimiza la aplicación.

**Tareas principales:**
1. **Background Tasks & Notificaciones:**
   - Integrar `expo-task-manager` y `expo-notifications`.
   - Si la app pasa a segundo plano con un temporizador activo, programar una notificación local que avise cuando el tiempo expire.
2. **Recordatorios Inteligentes:**
   - Enviar notificaciones basadas en los días de entreno seleccionados por el usuario (ej. recordatorios de consumo de agua o inicio de sesión).
3. **Validación:**
   - Comprobar permisos nativos de notificaciones en Android/iOS y cancelar notificaciones pendientes si el usuario cancela el descanso manualmente.

---

## Fase 10: Analíticas Avanzadas de Sobrecarga Progresiva
**Objetivo:** Utilizar el campo `weight` (añadido en la Fase 4) para proveer insights útiles y automatización inteligente.

**Tareas principales:**
1. **Visualización de Volumen:**
   - Añadir una nueva pestaña o sección en "Progreso".
   - Dibujar gráficos (estilo Glassmorfismo) mostrando elTonelaje Total (Series × Reps × Peso) histórico por ejercicio.
2. **Algoritmo de Sugerencia:**
   - Al agregar una nueva serie en un entrenamiento, autocompletar el campo de "Peso" basándose en el levantamiento anterior.
   - Sugerir incrementos ligeros (+1.25kg / +2.5kg) si el usuario registró un RIR alto (ej. RIR > 2) en la última sesión.
3. **Validación:**
   - Prevenir sugerencias irracionales manejando valores nulos o ejercicios de peso corporal.

---

## Metodología de Ejecución
- **Aprobación:** Cada fase requerirá aprobación explícita del usuario antes de iniciar.
- **Commits:** Al terminar cada fase, se realizará una pausa, revisión general (Lint/TS) y un `git commit` semántico detallando el Problema, Causa y Solución.
- **Calidad:** Ninguna fase se dará por concluida si existen errores de TypeScript o dependencias huérfanas.

---

## Estado de implementación

### Fase 6: completada

La app ya usa Expo Router, pantallas separadas y un `WorkoutProvider` para el estado y la persistencia local.

### Fase 7: respaldo y auditoría

- La exportación e importación JSON ya estaban disponibles en Ajustes; ahora las exportaciones leen las tablas dentro de una transacción para obtener una copia consistente.
- La versión 5 del esquema añade `audit_logs` como registro append-only. Cada cambio de peso o repeticiones de una serie de una sesión completada guarda los valores anterior y nuevo, la fecha de edición y una instantánea del contexto de la sesión y el ejercicio.
- Los backups versión 5 incluyen el registro de auditoría. Se mantiene la importación de las versiones 1 a 4; esas copias anteriores se restauran sin registros de auditoría.
- La restauración sigue siendo transaccional y reemplaza los datos locales después de la confirmación del usuario.
- El JSON exportado no está cifrado. La interfaz actual no ofrece edición de sesiones terminadas; el registro audita los cambios que lleguen a `updateWorkoutSet` para esas sesiones.
- Validado con TypeScript, ESLint, exportación Android y una comprobación SQLite de append-only y paridad de la tabla de auditoría al serializar y restaurar.

### Fase 8: modo presentación

- Se activa o desactiva con cinco pulsaciones rápidas sobre la versión de la app en Ajustes.
- El estado queda guardado en `app_settings` de SQLite y se conserva al reiniciar.
- Oculta la creación, edición, duplicación y eliminación de rutinas; también oculta la eliminación de sesiones, ejercicios y series, el registro manual de marcas y las etiquetas de origen “Manual/Detectada”.
- Las marcas se muestran con una etiqueta neutral. Los registros de auditoría siguen sin exponerse en la interfaz.
- La pantalla de historial todavía no permite editar sesiones completadas, por lo que tampoco ofrece una acción de edición histórica que haya que ocultar.
- Validado con TypeScript, ESLint y exportación Android.

### Fase 9: temporizador en segundo plano y notificaciones

- El temporizador usa una fecha límite absoluta guardada en `app_settings`; al volver a primer plano y al reiniciar la app, recalcula el tiempo restante en vez de depender de que un intervalo JavaScript siga ejecutándose.
- El aviso de descanso se programa como notificación local nativa. `+30s` cancela y reemplaza el aviso, mientras que “Saltar”, terminar la sesión y restaurar una copia cancelan el temporizador y su notificación.
- Los avisos de entrenamiento siguen los días y la hora local elegidos en Ajustes; su texto recuerda también hidratarse. Los canales Android se crean antes de pedir el permiso de notificaciones.
- No se añadió `expo-task-manager`: no hace falta ejecutar una tarea periódica para un temporizador corto; la fecha límite y el programador nativo cubren el caso sin mantener un proceso de fondo activo.
- Validado con `npx tsc --noEmit` y `npx expo export --platform android`. `npm run lint` termina correctamente con una advertencia preexistente sobre la dependencia `refresh` del efecto de inicio en `WorkoutContext.tsx`. Pendiente de comprobación en un dispositivo Android físico.

### Fase 10: analíticas y sobrecarga progresiva

- La gráfica histórica por ejercicio ya incluía tonelaje (`peso × repeticiones`), comparativa con la sesión anterior y filtros de semana, mes y rango personalizado; se conserva sin duplicar esa interfaz.
- Las series planificadas ya copiaban el historial al iniciar una sesión. Las series añadidas ahora precargan el último peso de la sesión actual o, si no hay uno, el de la sesión anterior comparable; el peso queda editable y no se cambian automáticamente las repeticiones ni el RIR.
- La propuesta de aumento es conservadora: requiere que todas las series objetivo alcancen el máximo del rango y superen el RIR objetivo. Sugiere `+1,25 kg` o `+2,5 lb`, sin aplicar el cambio automáticamente.
- No propone aumentos cuando la carga registrada es nula/cero o el ejercicio está identificado explícitamente como peso corporal. Si faltan series o datos de RIR, explica por qué mantiene la carga.
- Validado con `npx tsc --noEmit` y `npx expo export --platform android`. `npm run lint` termina correctamente con la misma advertencia preexistente sobre `refresh`. Pendiente de comprobación en un dispositivo Android físico.
