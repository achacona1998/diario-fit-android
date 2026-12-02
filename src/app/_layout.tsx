import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button } from "../components/ui";
import WorkoutModal from "../components/WorkoutModal";
import { ThemeProvider, useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";
import { WorkoutProvider } from "../context/WorkoutContext";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

function WorkoutShell() {
  const {
    busy,
    error,
    routines,
    sessions,
    setBusy,
    setError,
    refresh,
    secondsRemaining,
    setSecondsRemaining,
    toast,
    undoSetSnapshot,
    undoSetRemoval,
  } = useWorkout();
  const { COLORS, styles } = useThemeStyles();

  if (busy) {
    return (
      <SafeAreaView style={styles.app}>
        <StatusBar style={COLORS.statusBar} />
        <View style={styles.loading}>
          <ActivityIndicator color={COLORS.green} />
          <Text style={styles.brand}>DIARIO FIT</Text>
          <Text style={styles.bodyText}>Preparando tu diario local…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && routines.length === 0 && sessions.length === 0) {
    return (
      <SafeAreaView style={styles.app}>
        <StatusBar style={COLORS.statusBar} />
        <View style={styles.loading}>
          <Text style={styles.brand}>No se pudo iniciar</Text>
          <Text style={styles.bodyText}>{error}</Text>
          <Button
            title="Reintentar"
            onPress={() => {
              setBusy(true);
              setError("");
              void refresh()
                .catch((caught: unknown) =>
                  setError(caught instanceof Error ? caught.message : "Error"),
                )
                .finally(() => setBusy(false));
            }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.app}>
      <SafeAreaView style={styles.app}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <StatusBar style={COLORS.statusBar} />
          <Stack
            screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="settings" />
          </Stack>
          {secondsRemaining !== null ? (
            <View style={styles.restDock}>
              <View style={styles.restDockCopy}>
                <Text style={styles.restDockLabel}>DESCANSO</Text>
                <Text style={styles.restDockTimer}>
                  {Math.floor(secondsRemaining / 60)}:
                  {String(secondsRemaining % 60).padStart(2, "0")}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Añadir 30 segundos de descanso"
                style={styles.restDockButton}
                onPress={() =>
                  setSecondsRemaining((value) => (value || 0) + 30)
                }>
                <Text style={styles.restDockButtonText}>+30s</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Saltar descanso"
                style={styles.restDockSkip}
                onPress={() => setSecondsRemaining(null)}>
                <Text style={styles.restDockSkipText}>Saltar</Text>
              </Pressable>
            </View>
          ) : null}
          {toast ? (
            <View
              style={[
                styles.toast,
                secondsRemaining !== null && styles.toastAboveTimer,
              ]}>
              <Text style={styles.toastText}>{toast}</Text>
              {undoSetSnapshot ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void undoSetRemoval()}>
                  <Text style={styles.undoActionText}>Deshacer</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <WorkoutModal />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <WorkoutProvider>
          <WorkoutShell />
        </WorkoutProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
