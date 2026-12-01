# Plan de Refactorización Arquitectónica (Fase 6 - Parte 2)

## 1. Objetivo Principal
Actualmente, el archivo `src/app/index.tsx` contiene más de 4,000 líneas de código. Aloja absolutamente todo: el estado global de la aplicación (más de 30 `useState`), la lógica de conexión con SQLite, el enrutamiento manual y la interfaz de usuario de todas las pantallas. 

El objetivo de esta fase es **desacoplar la lógica del estado global y dividir la UI en múltiples archivos** utilizando el estándar moderno de **Expo Router**, garantizando la máxima escalabilidad y un tipado estricto (TypeScript) sin romper la aplicación.

## 2. Arquitectura Propuesta (Estado Final)

La aplicación pasará de ser un monolito a tener la siguiente estructura de carpetas:

```text
src/
 ├── context/
 │    └── WorkoutContext.tsx      # (NUEVO) Estado global y lógica de BD.
 ├── hooks/
 │    ├── useTheme.tsx            # (Ya existe) Lógica de colores.
 │    └── useWorkout.ts           # (NUEVO) Hook para consumir el WorkoutContext.
 ├── components/
 │    ├── ui.tsx                  # (Ya existe) Componentes base.
 │    └── Logo.tsx                # (Ya existe) Componente SVG del logo.
 └── app/
      ├── _layout.tsx             # (NUEVO) Proveedor global (Theme + Workout).
      ├── (tabs)/                 # (NUEVO) Navegación principal por pestañas.
      │    ├── _layout.tsx        # Configuración del Tab Bar inferior.
      │    ├── index.tsx          # Pantalla: Inicio
      │    ├── routines.tsx       # Pantalla: Rutinas
      │    ├── workout.tsx        # Pantalla: Entrenar
      │    ├── sessions.tsx       # Pantalla: Sesiones
      │    └── progress.tsx       # Pantalla: Progreso
      └── settings.tsx            # Pantalla: Ajustes (Modal o Stack).
```

## 3. Plan de Ejecución Paso a Paso

Para evitar regresiones y errores de tipado, la migración se hará mediante "Cirugía de Corazón Abierto" en 4 pasos controlados:

### Paso 3.1: Creación del Contexto (`WorkoutContext.tsx`)
- Definir una interfaz TypeScript inmensa que describa exactamente el estado actual (`Routine[]`, `WorkoutSession[]`, etc.) y todas las funciones mutadoras (`saveSet`, `finishSession`, etc.).
- Extraer los `useState`, `useEffect` y funciones de base de datos desde `index.tsx` hacia el nuevo `WorkoutProvider`.
- Exponer el hook `useWorkout()` para que cualquier componente pueda leer y escribir datos.

### Paso 3.2: Configuración del Enrutamiento (`_layout.tsx`)
- Crear el `src/app/_layout.tsx` para envolver la app con `<ThemeProvider>` y `<WorkoutProvider>`.
- Configurar el Tab Navigator (`src/app/(tabs)/_layout.tsx`) para reemplazar la barra de navegación manual que tenemos actualmente (la barra verde/oscura del fondo).

### Paso 3.3: Migración de Pantallas (Screens)
Mover el código de renderizado de cada sección actual hacia su propio archivo, reemplazando el paso de props manuales por el consumo directo del contexto:
- Extraer `renderWelcome()` y `renderOnboarding()` a `index.tsx`.
- Extraer `renderRoutines()` a `routines.tsx`.
- Extraer `renderWorkout()` a `workout.tsx`.
- Extraer `renderSessions()` a `sessions.tsx`.
- Extraer `renderProgress()` a `progress.tsx`.

### Paso 3.4: Limpieza y Auditoría (TypeScript & ESLint)
- Eliminar el archivo monolítico antiguo.
- Ejecutar `npx tsc --noEmit` y `npx expo lint` para asegurar que las referencias, imports y props no tengan ni una sola advertencia.
- Validar el inicio de la app para asegurar que SQLite arranca correctamente dentro del nuevo Provider.

## 4. Riesgos y Mitigaciones
- **Riesgo:** Pérdida de referencias en TypeScript al mover más de 50 variables y funciones.
  - **Mitigación:** Se definirá la interfaz del Contexto *antes* de mover el código, garantizando que el compilador nos avise si falta algo.
- **Riesgo:** Renderizados en cascada excesivos al tener todo en un Context.
  - **Mitigación:** Se usarán `useMemo` y `useCallback` en el Provider para memorizar las funciones de la base de datos y evitar que los componentes hijos se re-rendericen sin necesidad.
- **Riesgo:** Pérdida de estado al navegar.
  - **Mitigación:** Expo Router mantiene el estado de las pestañas (Tabs) en memoria, por lo que la transición será incluso más suave que el sistema manual actual.
