# Plan de Mejoras y Actualizaciones - Diario Fit

Este documento detalla las 15 mejoras solicitadas, divididas en fases estructuradas. Siguiendo las preferencias del usuario, cada fase se ejecutará de forma secuencial, requiriendo revisión y un commit en Git antes de avanzar a la siguiente.

## Fase 1: Estilo Global y Estructura Base (UI & Glassmorfismo)
- **Colores Deportivos:** Actualizar `LIGHT_COLORS` y `DARK_COLORS` hacia una paleta vibrante, deportiva y llamativa (ej. neones, lima, naranja, alto contraste).
- **Glassmorfismo:** Implementar el estilo glassmorfismo en tarjetas, modales y contenedores principales (fondos translúcidos, desenfoque/blur, bordes sutiles). Se usará `expo-blur` si es necesario.
- **Ancho y SafeArea:** Configurar márgenes o `SafeAreaView` global para evitar que la app ocupe el 100% absoluto y choque con botones de navegación y barra de estado.
- **Mejora de Iconos:** Actualizar y estandarizar los iconos para que sean más consistentes y encajen con la temática deportiva.

## Fase 2: Experiencia de Usuario (UX) en Formularios y Modales
- **Autoscroll en Entradas de Texto:** Implementar `KeyboardAvoidingView` o vistas con autoscroll al teclado para que el contenido no quede oculto al escribir.
- **Botones de Cierre en Modales:** Reposicionar todos los botones de cerrar de los modales hacia la esquina superior (derecha o izquierda), haciéndolos funcionales y removiéndolos del centro.

## Fase 3: Flujo de Rutinas y Sesiones
- **Sincronización de Días de Entreno:** Al configurar/seleccionar los días de entreno en el inicio, estos deben reflejarse automáticamente en el apartado de rutinas.
- **Redirección a Edición de Rutina:** Al crear y validar una rutina, dirigir inmediatamente a la sección correspondiente para agregar ejercicios y editar la rutina directamente.
- **Múltiples Ejercicios por Sección:** Solucionar la restricción del sistema que actualmente impide agregar más de un ejercicio por sección.
- **Validación de Secciones Vacías:** Impedir que una sección sin ejercicios pueda ser iniciada, finalizada o contabilizada como completada.

## Fase 4: Biblioteca y Creación de Ejercicios
- **Edición en Biblioteca:** Habilitar la edición de la ficha de un ejercicio directamente desde la Biblioteca de ejercicios.
- **Flujo Ágil para Agregar Ejercicio:** Hacer opcional la navegación a la biblioteca al agregar un ejercicio a una rutina. Por defecto, se permitirá introducir el ejercicio rápidamente (similar a "crear ejercicio personalizado").
- **Corrección en Creación de Ejercicios:** Arreglar el error (crash/bug) al crear un ejercicio y eliminar el campo de "Alternativas" del formulario.
- **Contexto de Peso en Ejercicios:** Incluir el registro del peso (además de reps y RIR) en la configuración del ejercicio para proveer contexto al sistema de sugerencia de sobrecarga progresiva.

## Fase 5: Seguimiento Diario (Daily Tracking)
- **Visibilidad de Hábitos Diarios:** Restaurar o hacer visible la sección de registro de agua, sueño, suplementos, etc., que actualmente no se encuentra en la UI.

---

**Protocolo de Ejecución:**
1. Aprobación de este plan.
2. Ejecución de la **Fase 1**.
3. Revisión del usuario y validación visual.
4. Commit de Git.
5. Continuar con la **Fase 2**, y así sucesivamente.
