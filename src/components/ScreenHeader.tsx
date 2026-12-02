import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";
import Logo from "./Logo";

export default function ScreenHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const { COLORS, styles } = useThemeStyles();
  const { navigateTo } = useWorkout();

  return (
    <View style={styles.pageHeader}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <Logo width={22} height={19} />
          <Text style={styles.eyebrow}>DIARIO FIT</Text>
        </View>
        <Text style={styles.pageTitle}>{title}</Text>
        <Text style={styles.pageSubtitle}>{subtitle}</Text>
      </View>
      {title !== "Ajustes" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir ajustes"
          style={styles.settingsButton}
          onPress={() => navigateTo("Ajustes")}>
          <Ionicons
            name="settings-outline"
            size={19}
            color={String(COLORS.green)}
          />
        </Pressable>
      ) : null}
    </View>
  );
}
