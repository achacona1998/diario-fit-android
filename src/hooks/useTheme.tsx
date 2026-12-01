import { createContext, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { LIGHT_COLORS, DARK_COLORS } from "../constants/theme";
import { createStyles } from "../utils/styles";

export const ThemeContext = createContext(LIGHT_COLORS);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const colorScheme = useColorScheme();
  const currentColors = colorScheme === "dark" ? DARK_COLORS : LIGHT_COLORS;
  
  return (
    <ThemeContext.Provider value={currentColors}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeColors() {
  return useContext(ThemeContext);
}

export function useThemeStyles() {
  const COLORS = useContext(ThemeContext);
  const styles = useMemo(() => createStyles(COLORS), [COLORS]);
  return { COLORS, styles };
}
