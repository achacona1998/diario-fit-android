import { createContext, useContext, useMemo } from "react";
import { DARK_COLORS } from "../constants/theme";
import { createStyles } from "../utils/styles";

export const ThemeContext = createContext(DARK_COLORS);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeContext.Provider value={DARK_COLORS}>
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
