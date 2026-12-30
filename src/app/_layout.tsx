import { StatusBar } from "react-native";
import { Stack } from "expo-router";
import "@/icons";
import { AppTheme, useAppTheme } from "@/theme/AppTheme";

function Screens() {
  const { mode, page } = useAppTheme();
  return (
    <>
      <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: page } }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <AppTheme>
      <Screens />
    </AppTheme>
  );
}
