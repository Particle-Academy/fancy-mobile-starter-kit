import { Stack } from "expo-router";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

// A repair opened from Home or from a link has the list under it, so "back" works.
export const unstable_settings = { anchor: "index" };

export default function RepairsLayout() {
  const { colors, page, mark } = useAppTheme();
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: page },
        headerStyle: { backgroundColor: page },
        headerTintColor: mark,
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false, title: labels.repairs.heading }} />
      <Stack.Screen name="[id]" options={{ title: labels.repair.heading, headerBackTitle: labels.back }} />
    </Stack>
  );
}
