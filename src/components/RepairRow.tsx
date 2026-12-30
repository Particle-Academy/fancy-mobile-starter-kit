import { View } from "react-native";
import { Icon, Text, type ListItem } from "@particle-academy/react-native-fancy";
import type { Repair, RepairStatus } from "@/api/repairs";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

const ICON: Record<RepairStatus, string> = { new: "circle-dashed", planned: "calendar-clock", done: "circle-check" };

/** How far a repair is, as an icon with the word next to it. */
export function StatusMark({ status }: { status: RepairStatus }) {
  const { colors, mark } = useAppTheme();
  const color = status === "done" ? colors["text-muted"] : mark;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name={ICON[status]} size="sm" color={color} />
      <Text size="sm" weight="medium" style={{ color }}>{labels.status[status]}</Text>
    </View>
  );
}

export interface RepairItem extends ListItem {
  repair: Repair;
}

/** A repair as a row of a `List`. The label is what a screen reader says for the whole row. */
export function toItem(repair: Repair): RepairItem {
  const { id, title, room, status, urgent, reportedOn } = repair;
  const meta = labels.repairs.meta(room, labels.date(reportedOn));
  return {
    id, title, meta, repair,
    accessibilityLabel: [title, labels.status[status], urgent && status !== "done" && labels.repairs.urgent, meta].filter(Boolean).join(", "),
  };
}

export function RepairRow({ item: { title, meta, repair } }: { item: RepairItem }) {
  const { colors } = useAppTheme();
  return (
    <>
      <View style={{ flex: 1, gap: 2, paddingVertical: 4 }}>
        <Text weight="semibold">{title}</Text>
        <Text size="sm" color="muted">{meta}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 2, paddingTop: 4 }}>
          <StatusMark status={repair.status} />
          {repair.urgent && repair.status !== "done" ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Icon name="circle-alert" size="sm" color={colors.error} />
              <Text size="sm" weight="medium" color="danger">{labels.repairs.urgent}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Icon name="chevron-right" size="sm" color={colors["text-muted"]} />
    </>
  );
}
