import { View } from "react-native";
import Constants from "expo-constants";
import { Icon, List, Text, type ThemeMode } from "@particle-academy/react-native-fancy";
import { GUTTER, Heading, Page, Subheading } from "@/components/Page";
import { labels } from "@/labels";
import { useAppTheme, useThemeChoice } from "@/theme/AppTheme";

const say = labels.settings;
const MODES: Array<{ id: ThemeMode; title: string }> = [
  { id: "system", title: say.system },
  { id: "light", title: say.light },
  { id: "dark", title: say.dark },
];

export default function Settings() {
  const { mode, setMode } = useThemeChoice();
  const { mark } = useAppTheme();
  const { name = "", version = "" } = Constants.expoConfig ?? {};

  return (
    <Page testID="settings">
      <List
        testID="theme"
        items={MODES}
        value={mode}
        onChange={(id) => setMode(id as ThemeMode)}
        renderRow={(item) => (
          <>
            <Text weight={item.id === mode ? "semibold" : "normal"} style={{ flex: 1 }}>{item.title}</Text>
            {item.id === mode ? <Icon name="check" color={mark} /> : null}
          </>
        )}
        header={
          <View style={{ padding: GUTTER, paddingBottom: 12, gap: 24 }}>
            <Heading testID="settings-heading">{say.heading}</Heading>
            <Subheading>{say.look}</Subheading>
          </View>
        }
        footer={
          <View style={{ padding: GUTTER, gap: 32 }}>
            <Text size="sm" color="muted">{say.lasts}</Text>
            <View style={{ gap: 8 }}>
              <Subheading>{say.about}</Subheading>
              <Text testID="settings-version">{say.version(name, version)}</Text>
              <Text size="sm" color="muted">{say.exampleData}</Text>
            </View>
          </View>
        }
      />
    </Page>
  );
}
