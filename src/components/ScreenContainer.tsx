import type { ReactNode } from "react";
import { ScrollView, Text } from "react-native";
import { NestableScrollContainer } from "react-native-draggable-flatlist";
import { useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";

export default function ScreenContainer({
  children,
  nested = false,
}: {
  children: ReactNode;
  nested?: boolean;
}) {
  const { styles } = useThemeStyles();
  const { error, secondsRemaining } = useWorkout();
  const contentContainerStyle = [
    styles.scrollContent,
    secondsRemaining !== null && styles.scrollContentWithTimer,
  ];

  if (nested) {
    return (
      <NestableScrollContainer
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled">
        {children}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </NestableScrollContainer>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled">
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </ScrollView>
  );
}
