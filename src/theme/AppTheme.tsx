import { createContext, useContext, useState, type ReactNode } from "react";
import { ThemeProvider, useTheme, type ThemeMode } from "@particle-academy/react-native-fancy";
import { mark, page, panel, tokens } from "./brand";

interface Choice {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ChoiceContext = createContext<Choice>({ mode: "system", setMode: () => {} });

/** Light, dark, or the same as the phone. The choice lasts until the app is closed. */
export function AppTheme({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("system");
  return (
    <ChoiceContext.Provider value={{ mode, setMode }}>
      <ThemeProvider mode={mode} tokens={tokens}>{children}</ThemeProvider>
    </ChoiceContext.Provider>
  );
}

/** What the person chose in Settings, and how to change it. */
export const useThemeChoice = () => useContext(ChoiceContext);

/** The kit's theme, with this app's own colours for the mode in use. */
export function useAppTheme() {
  const theme = useTheme();
  return { ...theme, page: page[theme.mode], panel: panel[theme.mode], mark: mark[theme.mode] };
}
