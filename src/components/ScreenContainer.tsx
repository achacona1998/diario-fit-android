import type { ComponentRef, ReactNode, RefObject } from "react";
import { ScrollView, Text } from "react-native";
import { NestableScrollContainer } from "react-native-draggable-flatlist";
import { useThemeStyles } from "../hooks/useTheme";
import { useWorkout } from "../hooks/useWorkout";

export default function ScreenContainer({
  children,
  nested = false,
  scrollRef,
}: {
  children: ReactNode;
  nested?: boolean;
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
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
        style={styles.screenSurface}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled">
        {children}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </NestableScrollContainer>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screenSurface}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled">
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </ScrollView>
  );
}
