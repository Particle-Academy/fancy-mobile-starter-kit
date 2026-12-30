import { View } from "react-native";
import { Button, Text } from "@particle-academy/react-native-fancy";

/** One of a few, side by side: a row of Buttons, because the kit has no such control yet. */
export function Choice<T extends string>({ label, options, value, onChange, testID }: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  testID: string;
}) {
  return (
    <View style={{ gap: 6 }} accessibilityLabel={label} testID={testID}>
      <Text size="sm" weight="medium">{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => (
          <Button
            key={option.value}
            active={option.value === value}
            onPress={() => onChange(option.value)}
            accessibilityLabel={`${label}: ${option.label}`}
            testID={`${testID}-${option.value}`}
          >
            {option.label}
          </Button>
        ))}
      </View>
    </View>
  );
}
