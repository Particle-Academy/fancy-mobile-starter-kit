import { View } from "react-native";
import { Button, Icon, Text } from "@particle-academy/react-native-fancy";
import type { ApiError } from "@/api/client";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

/** What went wrong, in words, with a line for the developer while the app is in development. */
export function errorText(error: ApiError, dev: boolean = __DEV__): string {
  const hint = dev ? labels.errors.dev[error.kind] : undefined;
  return [labels.errors.kind[error.kind], hint].filter(Boolean).join(" ");
}

/** In place of what did not load. */
export function ErrorView({ error, onRetry, busy = false, testID = "error" }: {
  error: ApiError;
  onRetry: () => void;
  busy?: boolean;
  testID?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View testID={testID} accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: 12, padding: 24 }}>
      <Icon name="circle-alert" size="xl" color={colors.error} />
      <Text role="heading" weight="semibold" size="lg" style={{ textAlign: "center" }}>{labels.errors.title}</Text>
      <Text color="muted" testID={`${testID}-text`} style={{ textAlign: "center" }}>{errorText(error)}</Text>
      <Button icon="refresh-cw" onPress={onRetry} loading={busy} testID={`${testID}-retry`}>{labels.errors.retry}</Button>
    </View>
  );
}
