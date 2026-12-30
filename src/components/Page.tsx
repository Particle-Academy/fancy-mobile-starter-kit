import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@particle-academy/react-native-fancy";
import { useAppTheme } from "@/theme/AppTheme";

/** The margin at both sides of a screen. The rows of a `List` have the same one, so titles and rows line up. */
export const GUTTER = 16;

/** How far text that is big already grows with the text size of the phone: past this, a long word no longer fits a line. */
export const BIG_TEXT_LIMIT = 2;

/** The space around a screen of a tab: clear of the clock, the camera and the rounded corners. */
export function Page({ children, testID }: { children: ReactNode; testID: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      testID={testID}
      style={{ flex: 1, backgroundColor: useAppTheme().page, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      {children}
    </View>
  );
}

/** The name of a screen, and a line under it. */
export function Heading({ children, note, testID }: { children: string; note?: string; testID?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text role="heading" testID={testID} weight="bold" maxFontSizeMultiplier={BIG_TEXT_LIMIT} style={{ fontSize: 30, lineHeight: 36 }}>{children}</Text>
      {note ? <Text color="muted" testID={testID && `${testID}-note`}>{note}</Text> : null}
    </View>
  );
}

/** The name of a part of a screen. */
export function Subheading({ children }: { children: string }) {
  return <Text role="heading" size="sm" weight="semibold" color="muted">{children}</Text>;
}
