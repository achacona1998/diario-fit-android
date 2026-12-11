import { Alert } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  exportDatabaseBackup,
  getSettings,
  importDatabaseBackup,
  listMeasurements,
  listRecentSessions,
} from "../database";
import {
  SET_TYPE_LABELS,
  csvRow,
  displayNumber,
  escapeHtml,
  formatDate,
  localDateString,
  sessionDuration,
  type Screen,
} from "../utils/workout";
import {
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
} from "../utils/backupEncryption";

export type UseBackupsOptions = {
  weightUnit: string;
  lengthUnit: string;
  profileName: string;
  run: (action: () => Promise<void>, success?: string) => Promise<void>;
  navigateTo: (screen: Screen) => void;
  cancelRestTimer: () => Promise<void>;
  synchronizeTrainingReminders: (reminder: {
    enabled?: boolean;
    days?: number[];
    time?: string;
  }) => Promise<void>;
};

export function useBackups({
  weightUnit,
  lengthUnit,
  profileName,
  run,
  navigateTo,
  cancelRestTimer,
  synchronizeTrainingReminders,
}: UseBackupsOptions) {
  async function exportBackup() {
    const directory = FileSystem.cacheDirectory;
    if (!directory)
      throw new Error("No se encontró una carpeta local para crear la copia.");
    const filename = `diario-fit-${new Date().toISOString().slice(0, 10)}.json`;
    const uri = `${directory}${filename}`;
    await FileSystem.writeAsStringAsync(uri, await exportDatabaseBackup());
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    await Sharing.shareAsync(uri, {
      mimeType: "application/json",
      dialogTitle: "Guardar copia de Diario Fit",
    });
  }

  async function exportEncryptedBackup(password: string) {
    const encryptedContent = await encryptBackup(
      await exportDatabaseBackup(),
      password,
    );
    await shareTextExport(
      `diario-fit-cifrada-${new Date().toISOString().slice(0, 10)}.json`,
      encryptedContent,
      "application/json",
    );
  }

  async function shareTextExport(
    filename: string,
    content: string,
    mimeType: string,
  ) {
    const directory = FileSystem.cacheDirectory;
    if (!directory)
      throw new Error(
        "No se encontró una carpeta local para crear la exportación.",
      );
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    const uri = `${directory}${filename}`;
    await FileSystem.writeAsStringAsync(uri, content);
    await Sharing.shareAsync(uri, {
      mimeType,
      dialogTitle: "Guardar exportación de Diario Fit",
    });
  }

  async function exportSessionsCsv() {
    const allSessions = await listRecentSessions(null);
    const rows = [
      csvRow([
        "Fecha",
        "Sesión",
        "N.º de sesión",
        "Entrenamiento de",
        "Bloque",
        "Mesociclo",
        "Microciclo",
        "Ejercicio",
        "Grupo muscular",
        "Equipo",
        "Serie",
        "Tipo de serie",
        "Peso",
        "Unidad de peso",
        "Repeticiones",
        "RIR",
        "Descanso (s)",
        "Notas del ejercicio",
        "Energía (1-5)",
        "Sueño (h)",
        "Agua (ml)",
        "Suplementos",
        "Molestias",
        "Conclusiones",
      ]),
    ];
    for (const session of allSessions) {
      const base = [
        session.date,
        session.name,
        session.sessionNumber,
        session.trainingOf,
        session.block,
        session.mesocycle,
        session.microcycle,
      ];
      if (session.exercises.length === 0)
        rows.push(
          csvRow([
            ...base,
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            session.energyRating,
            session.sleepHours,
            session.waterMl,
            session.supplements,
            session.discomfortNotes,
            session.conclusions,
          ]),
        );
      for (const exercise of session.exercises) {
        const sets = exercise.sets.length ? exercise.sets : [null];
        for (const set of sets) {
          rows.push(
            csvRow([
              ...base,
              exercise.name,
              exercise.muscleGroup,
              exercise.equipment,
              set?.setNumber ?? "",
              set?.type ? SET_TYPE_LABELS[set.type] : "",
              set?.weight,
              weightUnit,
              set?.reps,
              set?.rir,
              set?.restSeconds,
              exercise.notes,
              session.energyRating,
              session.sleepHours,
              session.waterMl,
              session.supplements,
              session.discomfortNotes,
              session.conclusions,
            ]),
          );
        }
      }
    }
    const filename = `diario-fit-sesiones-${localDateString()}.csv`;
    await shareTextExport(filename, `\uFEFF${rows.join("\r\n")}`, "text/csv");
  }

  async function exportMeasurementsCsv() {
    const allMeasurements = await listMeasurements();
    const rows = [
      csvRow([
        "Fecha",
        "Semana desde",
        `Peso corporal (${weightUnit})`,
        "Grasa corporal (%)",
        `Pecho (${lengthUnit})`,
        `Hombros (${lengthUnit})`,
        `Brazo derecho (${lengthUnit})`,
        `Brazo izquierdo (${lengthUnit})`,
        `Cintura (${lengthUnit})`,
        `Cadera (${lengthUnit})`,
        `Muslo derecho (${lengthUnit})`,
        `Muslo izquierdo (${lengthUnit})`,
        `Pantorrilla derecha (${lengthUnit})`,
        `Pantorrilla izquierda (${lengthUnit})`,
      ]),
    ];
    for (const item of allMeasurements)
      rows.push(
        csvRow([
          item.date,
          item.weekStart,
          item.weight,
          item.bodyFat,
          item.chest,
          item.shoulders,
          item.rightArm,
          item.leftArm,
          item.waist,
          item.hips,
          item.rightThigh,
          item.leftThigh,
          item.rightCalf,
          item.leftCalf,
        ]),
      );
    const filename = `diario-fit-medidas-${localDateString()}.csv`;
    await shareTextExport(filename, `\uFEFF${rows.join("\r\n")}`, "text/csv");
  }

  async function exportPdfReport() {
    const [reportSessions, allMeasurements] = await Promise.all([
      listRecentSessions(50),
      listMeasurements(),
    ]);
    const sessionRows = reportSessions
      .map((session) => {
        const exerciseList = session.exercises
          .map((exercise) => {
            const sets = exercise.sets
              .filter((set) => set.reps !== null)
              .map((set) =>
                set.weight === null
                  ? `${set.reps} reps${set.rir === null ? "" : ` · RIR ${displayNumber(set.rir)}`}`
                  : `${displayNumber(set.weight)} ${weightUnit} × ${set.reps} reps${set.rir === null ? "" : ` · RIR ${displayNumber(set.rir)}`}`,
              )
              .join("; ");
            return `<li><strong>${escapeHtml(exercise.name)}</strong>${sets ? `: ${escapeHtml(sets)}` : ""}</li>`;
          })
          .join("");
        return `<tr><td>${escapeHtml(formatDate(session.date))}</td><td>${escapeHtml(session.name)}</td><td>${escapeHtml(sessionDuration(session))}</td><td><ul>${exerciseList}</ul></td><td>${escapeHtml(session.conclusions)}</td></tr>`;
      })
      .join("");
    const measurementRows = allMeasurements
      .slice(0, 12)
      .map(
        (item) =>
          `<tr><td>${escapeHtml(formatDate(item.date))}</td><td>${escapeHtml(item.weight === null ? "—" : `${displayNumber(item.weight)} ${weightUnit}`)}</td><td>${escapeHtml(item.bodyFat === null ? "—" : `${displayNumber(item.bodyFat)} %`)}</td><td>${escapeHtml(item.waist === null ? "—" : `${displayNumber(item.waist)} ${lengthUnit}`)}</td><td>${escapeHtml(item.chest === null ? "—" : `${displayNumber(item.chest)} ${lengthUnit}`)}</td></tr>`,
      )
      .join("");
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
      body{font-family:Arial,sans-serif;color:#17211d;padding:24px;font-size:11px}
      h1{color:#173c2a;margin-bottom:4px}h2{color:#20734b;margin-top:24px}
      p{color:#626e65}table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #dfe7df;padding:7px;vertical-align:top;text-align:left}
      th{background:#e6f4eb;color:#173c2a}ul{margin:0;padding-left:16px}li{margin:0 0 4px}
      .small{font-size:9px;color:#626e65}
    </style></head><body>
      <h1>Diario Fit</h1><p>Informe generado el ${escapeHtml(formatDate(localDateString()))}${profileName ? ` · ${escapeHtml(profileName)}` : ""}</p>
      <p class="small">Sesiones completadas más recientes (máximo 50) y medidas semanales más recientes (máximo 12).</p>
      <h2>Sesiones</h2><table><thead><tr><th>Fecha</th><th>Sesión</th><th>Duración</th><th>Ejercicios y series</th><th>Conclusiones</th></tr></thead><tbody>${sessionRows || "<tr><td colspan='5'>Aún no hay sesiones completadas.</td></tr>"}</tbody></table>
      <h2>Medidas corporales</h2><table><thead><tr><th>Fecha</th><th>Peso</th><th>Grasa</th><th>Cintura</th><th>Pecho</th></tr></thead><tbody>${measurementRows || "<tr><td colspan='5'>Aún no hay medidas registradas.</td></tr>"}</tbody></table>
    </body></html>`;
    const file = await Print.printToFileAsync({ html });
    if (!(await Sharing.isAvailableAsync()))
      throw new Error(
        "Compartir archivos no está disponible en este dispositivo.",
      );
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Guardar informe de Diario Fit",
    });
  }

  async function chooseBackup(password: string) {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["application/json", "text/json", "text/plain"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled) return;
    const file = picked.assets[0];
    if (!file) throw new Error("No se pudo leer el archivo seleccionado.");
    const pickedContent = await FileSystem.readAsStringAsync(file.uri);
    const content = isEncryptedBackup(pickedContent)
      ? await decryptBackup(pickedContent, password)
      : pickedContent;
    Alert.alert(
      "Reemplazar datos locales",
      "La restauración reemplazará rutinas, sesiones, medidas y marcas actuales. Exporta una copia antes si quieres conservarlos.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar copia",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              await importDatabaseBackup(content);
              await cancelRestTimer();
              const restoredSettings = await getSettings();
              const restoredReminder = JSON.parse(
                restoredSettings.reminder || '{"enabled":false}',
              );
              try {
                await synchronizeTrainingReminders(restoredReminder);
              } catch (caught) {
                Alert.alert(
                  "Copia restaurada",
                  caught instanceof Error
                    ? `Los datos se restauraron, pero no se pudieron actualizar los recordatorios: ${caught.message}`
                    : "Los datos se restauraron, pero no se pudieron actualizar los recordatorios.",
                );
              }
              navigateTo("Inicio");
            }, "Copia restaurada."),
        },
      ],
    );
  }

  return {
    exportBackup,
    exportEncryptedBackup,
    shareTextExport,
    exportSessionsCsv,
    exportMeasurementsCsv,
    exportPdfReport,
    chooseBackup,
  };
}
