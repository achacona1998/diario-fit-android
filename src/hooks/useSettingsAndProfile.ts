import { useRef, useState } from "react";
import { Alert } from "react-native";
import { AndroidImportance } from "expo-notifications";
import * as Notifications from "expo-notifications";
import {
  getWeekStart,
  saveMeasurement,
  setSetting,
  updateSessionNotes,
} from "../database";
import { EMPTY_HEADER, makeId, type HeaderDefaults } from "../utils/workout";
import type { RunRef } from "./useWorkoutData";

export type UseSettingsAndProfileOptions = {
  runRef: RunRef;
  refresh: () => Promise<void>;
};

export function useSettingsAndProfile({
  runRef,
  refresh,
}: UseSettingsAndProfileOptions) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const presentationMode = settings.presentation_mode === "true";
  const presentationModeToggleRef = useRef(false);

  const [profileName, setProfileName] = useState("");

  const [profileTrainingDays, setProfileTrainingDays] = useState<number[]>([]);

  const [showOnboarding, setShowOnboarding] = useState(false);

  const [onboardingName, setOnboardingName] = useState("");

  const [onboardingWeight, setOnboardingWeight] = useState("");

  const [onboardingSystem, setOnboardingSystem] = useState<
    "metric" | "imperial"
  >("metric");

  const [onboardingDays, setOnboardingDays] = useState<number[]>([]);

  const [onboardingSaving, setOnboardingSaving] = useState(false);

  const [reminderEnabled, setReminderEnabled] = useState(false);

  const [reminderTime, setReminderTime] = useState("18:00");

  const [headerDefaults, setHeaderDefaults] =
    useState<HeaderDefaults>(EMPTY_HEADER);

  async function persistSetting(key: string, value: string) {
    await setSetting(key, value);
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function togglePresentationMode() {
    if (presentationModeToggleRef.current) return;
    presentationModeToggleRef.current = true;
    const enabled = !presentationMode;
    const value = String(enabled);
    try {
      await setSetting("presentation_mode", value);
      setSettings((current) => ({ ...current, presentation_mode: value }));
      Alert.alert(
        "Modo presentación",
        enabled ? "Activado en este dispositivo." : "Desactivado.",
      );
    } finally {
      presentationModeToggleRef.current = false;
    }
  }

  async function saveSessionNotes(
    sessionId: string,
    exerciseId: string,
    notes: string,
  ) {
    await updateSessionNotes(sessionId, exerciseId, notes);
  }

  async function completeOnboarding() {
    const name = onboardingName.trim();
    const weight =
      onboardingWeight.trim() === "" ? null : Number(onboardingWeight);
    if (!name) {
      Alert.alert(
        "Falta tu nombre",
        "Escribe cómo quieres que te llamemos en la app.",
      );
      return;
    }
    if (weight !== null && (!Number.isFinite(weight) || weight <= 0)) {
      Alert.alert(
        "Revisa el peso",
        "El peso debe ser un número mayor que cero, o puedes dejarlo en blanco.",
      );
      return;
    }
    setOnboardingSaving(true);
    try {
      await setSetting("system", onboardingSystem);
      await setSetting(
        "profile",
        JSON.stringify({ name, trainingDays: onboardingDays }),
      );
      if (weight !== null) {
        const now = new Date();
        const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        await saveMeasurement({
          id: makeId(),
          date,
          weekStart: getWeekStart(),
          weight,
          bodyFat: null,
          chest: null,
          shoulders: null,
          rightArm: null,
          leftArm: null,
          waist: null,
          hips: null,
          rightThigh: null,
          leftThigh: null,
          rightCalf: null,
          leftCalf: null,
        });
      }
      await refresh();
    } catch (caught) {
      Alert.alert(
        "No se pudo guardar tu perfil",
        caught instanceof Error ? caught.message : "Inténtalo de nuevo.",
      );
    } finally {
      setOnboardingSaving(false);
    }
  }

  async function saveProfile() {
    const name = profileName.trim();
    if (!name) {
      Alert.alert(
        "Falta tu nombre",
        "El nombre del perfil no puede quedar vacío.",
      );
      return;
    }
    await runRef.current(async () => {
      await setSetting(
        "profile",
        JSON.stringify({ name, trainingDays: profileTrainingDays }),
      );
    }, "Perfil actualizado.");
  }

  async function requestNotificationPermission() {
    await Notifications.setNotificationChannelAsync("rest", {
      name: "Descanso de series",
      importance: AndroidImportance.MAX,
      sound: "default",
    });
    await Notifications.setNotificationChannelAsync("training", {
      name: "Entrenamientos",
      importance: AndroidImportance.DEFAULT,
    });
    const currentPermission = await Notifications.getPermissionsAsync();
    if (currentPermission.granted) return true;
    if (!currentPermission.canAskAgain) {
      Alert.alert(
        "Permiso pendiente",
        "Android no concedió las notificaciones. Puedes habilitarlas después en Ajustes del teléfono.",
      );
      return false;
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permiso pendiente",
        "Android no concedió las notificaciones. Puedes habilitarlas después en Ajustes del teléfono.",
      );
      return false;
    }
    return true;
  }

  async function synchronizeTrainingReminders(reminder: {
    enabled?: boolean;
    days?: number[];
    time?: string;
  }) {
    const time = reminder.time || "18:00";
    if (reminder.enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw new Error("Indica una hora válida en formato HH:MM.");
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((item) => item.content.data?.category === "training")
        .map((item) =>
          Notifications.cancelScheduledNotificationAsync(item.identifier),
        ),
    );
    if (!reminder.enabled) return;
    await Notifications.setNotificationChannelAsync("training", {
      name: "Entrenamientos",
      importance: AndroidImportance.DEFAULT,
    });
    const [hour, minute] = time.split(":").map(Number);
    for (const weekday of reminder.days || [1, 3, 5]) {
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Diario Fit",
          body: "Hoy toca entrenar. Tu rutina te espera; recuerda hidratarte.",
          data: { category: "training" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: weekday === 0 ? 1 : weekday + 1,
          hour,
          minute,
          channelId: "training",
        },
      });
    }
  }

  async function saveReminders(
    enabled: boolean,
    time = reminderTime,
    selectedDays?: number[],
  ) {
    const reminder = JSON.parse(settings.reminder || '{"days":[1,3,5]}');
    reminder.enabled = enabled;
    reminder.time = time;
    if (selectedDays) reminder.days = selectedDays;
    if (enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      throw new Error("Indica una hora válida en formato HH:MM.");
    if (enabled && !(await requestNotificationPermission())) {
      setReminderEnabled(false);
      reminder.enabled = false;
      await synchronizeTrainingReminders(reminder);
      await setSetting("reminder", JSON.stringify(reminder));
      return;
    }
    await synchronizeTrainingReminders(reminder);
    await setSetting("reminder", JSON.stringify(reminder));
  }

  return {
    settings,
    setSettings,
    presentationMode,
    profileName,
    setProfileName,
    profileTrainingDays,
    setProfileTrainingDays,
    showOnboarding,
    setShowOnboarding,
    onboardingName,
    setOnboardingName,
    onboardingWeight,
    setOnboardingWeight,
    onboardingSystem,
    setOnboardingSystem,
    onboardingDays,
    setOnboardingDays,
    onboardingSaving,
    setOnboardingSaving,
    reminderEnabled,
    setReminderEnabled,
    reminderTime,
    setReminderTime,
    headerDefaults,
    setHeaderDefaults,
    persistSetting,
    togglePresentationMode,
    saveSessionNotes,
    completeOnboarding,
    saveProfile,
    saveReminders,
    requestNotificationPermission,
    synchronizeTrainingReminders,
  };
}
