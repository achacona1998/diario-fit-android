import { Card, Field, Button } from "../components/ui";
import { useThemeStyles } from "../hooks/useTheme";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { useRef, useState } from "react";
import * as LocalAuthentication from "expo-local-authentication";
import Constants from "expo-constants";
import {
  WEEKDAYS,
  SET_TYPE_LABELS,
  displayNumber,
  formatDate,
} from "../utils/workout";
import { useWorkout } from "../hooks/useWorkout";
import type { AuditLogEntry } from "../database";
import ScreenHeader from "../components/ScreenHeader";
import ScreenContainer from "../components/ScreenContainer";

function describeAudit(entry: AuditLogEntry, weightUnit: string): string {
  const changes: string[] = [];
  if (entry.previousWeight !== entry.newWeight) {
    changes.push(
      `Peso: ${displayNumber(entry.previousWeight)} → ${displayNumber(entry.newWeight)} ${weightUnit}`,
    );
  }
  if (entry.previousReps !== entry.newReps) {
    changes.push(
      `Reps: ${displayNumber(entry.previousReps, 0)} → ${displayNumber(entry.newReps, 0)}`,
    );
  }
  if (entry.previousRir !== entry.newRir) {
    changes.push(
      `RIR: ${displayNumber(entry.previousRir, 0)} → ${displayNumber(entry.newRir, 0)}`,
    );
  }
  if (entry.previousSetType !== entry.newSetType) {
    changes.push(
      `Tipo: ${entry.previousSetType ? SET_TYPE_LABELS[entry.previousSetType] : "Normal"} → ${
        entry.newSetType ? SET_TYPE_LABELS[entry.newSetType] : "Normal"
      }`,
    );
  }
  return changes.join("\n");
}

export default function SettingsScreen() {
  const {
    settings,
    profileName,
    setProfileName,
    profileTrainingDays,
    setProfileTrainingDays,
    reminderEnabled,
    setReminderEnabled,
    reminderTime,
    setReminderTime,
    headerDefaults,
    setHeaderDefaults,
    weightUnit,
    lengthUnit,
    run,
    saveProfile,
    saveReminders,
    exportBackup,
    exportEncryptedBackup,
    exportSessionsCsv,
    exportMeasurementsCsv,
    exportPdfReport,
    chooseBackup,
    persistSetting,
    togglePresentationMode,
    presentationMode,
    auditLogs,
  } = useWorkout();
  const { COLORS: currentColors, styles } = useThemeStyles();
  const [backupPassphrase, setBackupPassphrase] = useState("");
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  const versionTaps = useRef(0);
  const lastVersionTap = useRef(0);
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";
  function handleVersionTap() {
    const now = Date.now();
    versionTaps.current =
      now - lastVersionTap.current > 2000 ? 1 : versionTaps.current + 1;
    lastVersionTap.current = now;
    if (versionTaps.current < 5) return;
    versionTaps.current = 0;
    void togglePresentationMode().catch((caught: unknown) =>
      Alert.alert(
        "No se pudo cambiar el modo",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      ),
    );
  }
  function renderHeader(title: string, subtitle: string) {
    return <ScreenHeader title={title} subtitle={subtitle} />;
  }
  return <ScreenContainer>{renderSettings()}</ScreenContainer>;

  function renderSettings() {
    const selected = JSON.parse(settings.reminder || '{"days":[1,3,5]}');
    return (
      <>
        {renderHeader("Ajustes", "Preferencias y recordatorios locales.")}
        <Card>
          <Text style={styles.sectionTitle}>Tu perfil</Text>
          <Text style={styles.metaText}>
            Un perfil sencillo para personalizar tu diario.
          </Text>
          <Field
            label="Nombre"
            value={profileName}
            onChangeText={setProfileName}
            placeholder="¿Cómo te llamamos?"
          />
          <Text style={[styles.fieldLabel, styles.daysLabel]}>
            Días que prefieres entrenar
          </Text>
          <View style={styles.dayChips}>
            {WEEKDAYS.map((day) => {
              const isSelected = profileTrainingDays.includes(day.index);
              return (
                <Pressable
                  key={day.index}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`Entrenar ${day.title}`}
                  style={[styles.dayChip, isSelected && styles.dayChipSelected]}
                  onPress={() =>
                    setProfileTrainingDays((days) =>
                      isSelected
                        ? days.filter((value) => value !== day.index)
                        : [...days, day.index],
                    )
                  }>
                  <Text
                    style={[
                      styles.dayChipText,
                      isSelected && styles.dayChipTextSelected,
                    ]}>
                    {day.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.metaText}>
            Unidades usadas en tus registros: {weightUnit} y {lengthUnit}.
          </Text>
          <Button
            title="Guardar perfil"
            variant="secondary"
            onPress={() => void saveProfile()}
          />
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Recordatorios locales</Text>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName}>Avisos de entrenamiento</Text>
              <Text style={styles.metaText}>
                Funcionan sin conexión y pueden llegar con la app cerrada.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Avisos locales de entrenamiento"
              value={reminderEnabled}
              onValueChange={(value) => {
                setReminderEnabled(value);
                void run(() => saveReminders(value));
              }}
              trackColor={{ true: currentColors.green }}
            />
          </View>
          <Field
            label="Hora local"
            value={reminderTime}
            onChangeText={setReminderTime}
            placeholder="18:00"
          />
          <View style={styles.dayChips}>
            {WEEKDAYS.map((day) => {
              const isSelected = (selected.days || []).includes(day.index);
              return (
                <Pressable
                  key={day.index}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`Recordatorio ${day.title}`}
                  style={[styles.dayChip, isSelected && styles.dayChipSelected]}
                  onPress={() => {
                    const nextDays = isSelected
                      ? selected.days.filter(
                          (item: number) => item !== day.index,
                        )
                      : [...(selected.days || []), day.index];
                    const next = { ...selected, days: nextDays };
                    void run(async () => {
                      if (reminderEnabled)
                        await saveReminders(true, reminderTime, nextDays);
                      else
                        await persistSetting("reminder", JSON.stringify(next));
                    });
                  }}>
                  <Text
                    style={[
                      styles.dayChipText,
                      isSelected && styles.dayChipTextSelected,
                    ]}>
                    {day.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Button
            title="Guardar horario"
            variant="secondary"
            onPress={() =>
              void run(() => saveReminders(reminderEnabled, reminderTime))
            }
          />
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Cabeceras del diario</Text>
          <Text style={styles.metaText}>
            Los valores se copian al inicio de cada sesión.
          </Text>
          <Field
            label="Entrenamiento de"
            value={headerDefaults.trainingOf}
            onChangeText={(value) =>
              setHeaderDefaults((current) => ({
                ...current,
                trainingOf: value,
              }))
            }
          />
          <View style={styles.buttonRow}>
            <Field
              label="Bloque"
              value={String(headerDefaults.block)}
              onChangeText={(value) =>
                setHeaderDefaults((current) => ({
                  ...current,
                  block: Number(value) || 1,
                }))
              }
              keyboardType="numeric"
            />
            <Field
              label="Mesociclo"
              value={String(headerDefaults.mesocycle)}
              onChangeText={(value) =>
                setHeaderDefaults((current) => ({
                  ...current,
                  mesocycle: Number(value) || 1,
                }))
              }
              keyboardType="numeric"
            />
            <Field
              label="Microciclo"
              value={String(headerDefaults.microcycle)}
              onChangeText={(value) =>
                setHeaderDefaults((current) => ({
                  ...current,
                  microcycle: Number(value) || 1,
                }))
              }
              keyboardType="numeric"
            />
          </View>
          <Button
            title="Guardar cabeceras"
            variant="secondary"
            onPress={() =>
              void run(async () => {
                await persistSetting(
                  "header_defaults",
                  JSON.stringify(headerDefaults),
                );
              }, "Cabeceras actualizadas.")
            }
          />
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Privacidad</Text>
          <Text style={styles.bodyText}>
            La base de datos SQLite está dentro del almacenamiento privado de
            Android. No hay cuenta ni sincronización en la nube.
          </Text>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName}>Bloqueo biométrico</Text>
              <Text style={styles.metaText}>
                Solicita autenticación al volver a Diario Fit desde segundo
                plano.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Activar bloqueo biométrico de Diario Fit"
              value={settings.app_lock_enabled === "true"}
              onValueChange={(enabled) =>
                void run(
                  async () => {
                    if (enabled) {
                      if (
                        !(await LocalAuthentication.hasHardwareAsync()) ||
                        !(await LocalAuthentication.isEnrolledAsync())
                      ) {
                        throw new Error(
                          "Configura primero una huella o método biométrico en el dispositivo.",
                        );
                      }
                    }
                    await persistSetting("app_lock_enabled", String(enabled));
                  },
                  enabled
                    ? "Bloqueo biométrico activado."
                    : "Bloqueo desactivado.",
                )
              }
              trackColor={{ true: currentColors.green }}
            />
          </View>
          <Text style={styles.metaText}>
            Unidades actuales: {weightUnit} y {lengthUnit}.
          </Text>
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Copia de seguridad</Text>
          <Text style={styles.bodyText}>
            El JSON conserva tus datos, ajustes y auditoría de cambios para
            restaurarlos. Las copias anteriores a la versión 5 no incluyen la
            auditoría. La copia JSON normal no está cifrada. Para compartir una
            copia con más privacidad, usa el cifrado con una frase propia de al
            menos 12 caracteres. La frase no se guarda: sin ella no podrás
            restaurar la copia cifrada.
          </Text>
          <Field
            label="Frase para cifrar o restaurar"
            value={backupPassphrase}
            onChangeText={setBackupPassphrase}
            secureTextEntry
            placeholder="Al menos 12 caracteres"
          />
          <Field
            label="Confirmar frase al exportar"
            value={backupPassphraseConfirm}
            onChangeText={setBackupPassphraseConfirm}
            secureTextEntry
            placeholder="Repite la frase"
          />
          <Button
            title="Exportar copia JSON"
            variant="secondary"
            onPress={() => void run(exportBackup)}
          />
          <Button
            title={backupBusy ? "Cifrando copia..." : "Exportar copia cifrada"}
            variant="secondary"
            disabled={backupBusy}
            onPress={() =>
              void run(async () => {
                if (backupPassphrase !== backupPassphraseConfirm)
                  throw new Error("Las frases no coinciden.");
                setBackupBusy(true);
                try {
                  await exportEncryptedBackup(backupPassphrase);
                } finally {
                  setBackupBusy(false);
                }
              }, "Copia cifrada preparada.")
            }
          />
          <Button
            title="Exportar sesiones CSV"
            variant="secondary"
            onPress={() => void run(exportSessionsCsv)}
          />
          <Button
            title="Exportar medidas CSV"
            variant="secondary"
            onPress={() => void run(exportMeasurementsCsv)}
          />
          <Button
            title="Generar informe PDF"
            variant="secondary"
            onPress={() => void run(exportPdfReport)}
          />
          <Button
            title="Restaurar desde archivo"
            variant="secondary"
            onPress={() =>
              void chooseBackup(backupPassphrase).catch((caught: unknown) =>
                Alert.alert(
                  "No se pudo abrir la copia",
                  caught instanceof Error
                    ? caught.message
                    : "Error al seleccionar el archivo.",
                ),
              )
            }
          />
        </Card>
        {presentationMode ? null : (
          <Card>
            <Text style={styles.sectionTitle}>Auditoría de cambios</Text>
            <Text style={styles.bodyText}>
              Registro inmutable de las correcciones hechas en series ya
              guardadas. Solo se añaden entradas: no se pueden editar ni borrar.
            </Text>
            {auditLogs.length === 0 ? (
              <Text style={styles.metaText}>
                Aún no hay cambios registrados.
              </Text>
            ) : (
              auditLogs.slice(0, 50).map((entry) => (
                <View key={entry.id} style={styles.setEntry}>
                  <Text style={styles.exerciseName}>
                    {entry.exerciseName} · Serie {entry.setNumber}
                  </Text>
                  <Text style={styles.metaText}>
                    {entry.sessionName} ·{" "}
                    {formatDate(entry.changedAt, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </Text>
                  <Text style={[styles.bodyText, styles.auditChange]}>
                    {describeAudit(entry, weightUnit)}
                  </Text>
                </View>
              ))
            )}
          </Card>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Diario Fit, versión ${appVersion}`}
          onPress={handleVersionTap}
          style={{ alignSelf: "center", paddingVertical: 16 }}>
          <Text style={styles.metaText}>Diario Fit · v{appVersion}</Text>
        </Pressable>
      </>
    );
  }
}
