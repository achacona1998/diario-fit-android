import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  AppState,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import * as LocalAuthentication from "expo-local-authentication";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button } from "../components/ui";
import WorkoutModal from "../components/WorkoutModal";
import { ThemeProvider, useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";
import { WorkoutProvider } from "../context/WorkoutContext";

function AppLockGate({ children }: { children: ReactNode }) {
  const { busy, settings } = useWorkout();
  const { COLORS, styles } = useThemeStyles();
  const enabled = settings.app_lock_enabled === "true";
  const [unlocked, setUnlocked] = useState(false);
  const locked = enabled && !unlocked;
  const [authenticating, setAuthenticating] = useState(false);
  const [authError, setAuthError] = useState("");
  const authenticatingRef = useRef(false);
  const unlockedRef = useRef(unlocked);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    unlockedRef.current = unlocked;
  }, [unlocked]);

  const authenticate = useCallback(async () => {
    if (authenticatingRef.current) return;
    authenticatingRef.current = true;
    setAuthenticating(true);
    setAuthError("");
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Desbloquear Diario Fit",
        cancelLabel: "Cancelar",
      });
      if (result.success) {
        unlockedRef.current = true;
        setUnlocked(true);
      } else {
        setAuthError(
          "No se completó la autenticación. Puedes volver a intentarlo con la biometría o el método de desbloqueo del dispositivo.",
        );
      }
    } catch (caught) {
      setAuthError(
        caught instanceof Error
          ? caught.message
          : "No se pudo iniciar la autenticación.",
      );
    } finally {
      authenticatingRef.current = false;
      setAuthenticating(false);
    }
  }, []);

  useEffect(() => {
    if (busy || !enabled || unlocked) return;
    const prompt = setTimeout(() => void authenticate(), 100);
    return () => clearTimeout(prompt);
  }, [busy, enabled, unlocked, authenticate]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;
      if (enabled && previousState === "active" && nextState !== "active") {
        unlockedRef.current = false;
        setUnlocked(false);
      } else if (
        enabled &&
        previousState !== "active" &&
        nextState === "active" &&
        !unlockedRef.current
      ) {
        void authenticate();
      }
    });
    return () => subscription.remove();
  }, [enabled, authenticate]);

  return (
    <GestureHandlerRootView style={styles.app}>
      <View
        style={styles.app}
        accessibilityElementsHidden={locked}
        importantForAccessibility={
          locked ? "no-hide-descendants" : "auto"
        }>
        {children}
      </View>
      {locked ? (
        <SafeAreaView
          accessibilityViewIsModal
          style={[
            styles.app,
            StyleSheet.absoluteFill,
            { elevation: 1, zIndex: 1 },
          ]}>
          <StatusBar style={COLORS.statusBar} />
          <View style={styles.loading}>
            <Text style={styles.brand}>DIARIO FIT</Text>
            <Text style={styles.sectionTitle}>Diario protegido</Text>
            <Text style={styles.bodyText}>
              Desbloquea la app para ver tus datos locales.
            </Text>
            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
            <Button
              title={
                authenticating ? "Esperando autenticación..." : "Desbloquear"
              }
              onPress={() => void authenticate()}
              disabled={authenticating}
            />
          </View>
        </SafeAreaView>
      ) : null}
    </GestureHandlerRootView>
  );
}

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
    extendRestTimer,
    cancelRestTimer,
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
    <AppLockGate>
      <SafeAreaView style={styles.app}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <StatusBar style={COLORS.statusBar} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.paper },
            }}>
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
                onPress={() => void extendRestTimer(30)}>
                <Text style={styles.restDockButtonText}>+30s</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Saltar descanso"
                style={styles.restDockSkip}
                onPress={() => void cancelRestTimer()}>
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
    </AppLockGate>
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
