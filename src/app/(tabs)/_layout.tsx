import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeStyles } from "../../hooks/useTheme";
import { useWorkout } from "../../hooks/useWorkout";

const TAB_ICONS = {
  index: "home",
  routines: "list",
  workout: "add-circle",
  sessions: "time",
  progress: "trending-up",
} as const;

export default function TabsLayout() {
  const { COLORS, styles } = useThemeStyles();
  const { showOnboarding } = useWorkout();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: COLORS.paper },
        tabBarActiveTintColor: COLORS.green,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: [
          styles.bottomNav,
          {
            minHeight: 61 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
          },
          showOnboarding && { display: "none" },
        ],
        tabBarLabelStyle: styles.navLabel,
        tabBarItemStyle: styles.navItem,
        tabBarIcon: ({ color, size }) => {
          const icon =
            TAB_ICONS[route.name as keyof typeof TAB_ICONS] ?? "ellipse";
          return (
            <Ionicons
              name={icon}
              size={size}
              color={String(color)}
            />
          );
        },
      })}>
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="routines" options={{ title: "Rutinas" }} />
      <Tabs.Screen name="workout" options={{ title: "Entrenar" }} />
      <Tabs.Screen name="sessions" options={{ title: "Sesiones" }} />
      <Tabs.Screen name="progress" options={{ title: "Progreso" }} />
    </Tabs>
  );
}
