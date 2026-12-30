import { Tabs } from "expo-router";
import { Icon } from "@particle-academy/react-native-fancy";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

const icon = (name: string) => function TabIcon({ color }: { color: unknown }) {
  return <Icon name={name} size="lg" color={color as string} />;
};

export default function TabLayout() {
  const { colors, page, mark } = useAppTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: page },
        tabBarActiveTintColor: mark,
        tabBarInactiveTintColor: colors["text-muted"],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: labels.tabs.home, tabBarIcon: icon("house"), tabBarButtonTestID: "tab-home" }} />
      <Tabs.Screen name="repairs" options={{ title: labels.tabs.repairs, tabBarIcon: icon("wrench"), tabBarButtonTestID: "tab-repairs" }} />
      <Tabs.Screen name="report" options={{ title: labels.tabs.report, tabBarIcon: icon("square-pen"), tabBarButtonTestID: "tab-report" }} />
      <Tabs.Screen name="settings" options={{ title: labels.tabs.settings, tabBarIcon: icon("settings"), tabBarButtonTestID: "tab-settings" }} />
    </Tabs>
  );
}
