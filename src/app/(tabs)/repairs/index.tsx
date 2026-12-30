import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, List, Sheet, Text } from "@particle-academy/react-native-fancy";
import { listRepairs, type Repair, type RepairStatus } from "@/api/repairs";
import { useResource } from "@/api/useResource";
import { Choice } from "@/components/Choice";
import { ErrorView, errorText } from "@/components/ErrorView";
import { GUTTER, Heading, Page } from "@/components/Page";
import { RepairRow, toItem } from "@/components/RepairRow";
import { labels } from "@/labels";

interface Filter {
  status: RepairStatus | "all";
  urgent: boolean;
}

const NO_FILTER: Filter = { status: "all", urgent: false };
const STATUSES = (["all", "new", "planned", "done"] as const).map((value) => ({
  value,
  label: value === "all" ? labels.repairs.all : labels.status[value],
}));

const matches = ({ status, urgent }: Filter) => (repair: Repair) =>
  (status === "all" || repair.status === status) && (!urgent || repair.urgent);

export default function Repairs() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, refresh, retry } = useResource(listRepairs);
  const [filter, setFilter] = useState(NO_FILTER);
  const [open, setOpen] = useState(false);
  const shown = data?.filter(matches(filter)) ?? [];
  const on = (filter.status === "all" ? 0 : 1) + (filter.urgent ? 1 : 0);

  return (
    <Page testID="repairs">
      <List
        testID="repairs-list"
        items={shown.map(toItem)}
        renderRow={(item) => <RepairRow item={item} />}
        onItemPress={(item) => router.push(`/repairs/${encodeURIComponent(item.id)}`)}
        loading={loading}
        loadingLabel={labels.repairs.loading}
        empty={
          error && !data ? <ErrorView error={error} onRetry={retry} /> : on > 0 ? labels.repairs.emptyFiltered : labels.repairs.empty
        }
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={{ paddingBottom: 24 }}
        header={
          <View style={{ padding: GUTTER, paddingBottom: 12, gap: 16 }}>
            <Heading note={data && labels.repairs.count(shown.length)} testID="repairs-heading">{labels.repairs.heading}</Heading>
            {error && data ? (
              <View testID="repairs-old" accessibilityLiveRegion="polite">
                <Text size="sm" color="danger">{`${errorText(error)} ${labels.repairs.old}`}</Text>
              </View>
            ) : null}
            {data && data.length > 0 ? (
              <Button icon="list-filter" active={on > 0} onPress={() => setOpen(true)} testID="filter" style={{ alignSelf: "flex-start" }}>
                {on > 0 ? labels.repairs.filterOn(on) : labels.repairs.filter}
              </Button>
            ) : null}
          </View>
        }
      />

      <Sheet open={open} onOpenChange={setOpen} insets={insets} testID="filter-sheet">
        <Sheet.Header closeLabel={labels.close}>{labels.repairs.filterTitle}</Sheet.Header>
        <Sheet.Body>
          <View style={{ gap: 20 }}>
            <Choice
              label={labels.repairs.status}
              options={STATUSES}
              value={filter.status}
              onChange={(status) => setFilter({ ...filter, status })}
              testID="filter-status"
            />
            <Button
              icon={filter.urgent ? "check" : "circle-alert"}
              active={filter.urgent}
              onPress={() => setFilter({ ...filter, urgent: !filter.urgent })}
              testID="filter-urgent"
              style={{ alignSelf: "flex-start" }}
            >
              {labels.repairs.onlyUrgent}
            </Button>
          </View>
        </Sheet.Body>
        <Sheet.Footer>
          <Button variant="ghost" onPress={() => setFilter(NO_FILTER)} disabled={on === 0} testID="filter-clear">{labels.repairs.clear}</Button>
          <Button color="accent" onPress={() => setOpen(false)} testID="filter-show">{labels.repairs.show(shown.length)}</Button>
        </Sheet.Footer>
      </Sheet>
    </Page>
  );
}
