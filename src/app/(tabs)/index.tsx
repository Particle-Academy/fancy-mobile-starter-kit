import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button, List, Text } from "@particle-academy/react-native-fancy";
import { listRepairs, type Repair } from "@/api/repairs";
import { useResource } from "@/api/useResource";
import { ErrorView } from "@/components/ErrorView";
import { BIG_TEXT_LIMIT, GUTTER, Heading, Page, Subheading } from "@/components/Page";
import { RepairRow, toItem } from "@/components/RepairRow";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

/** The planned repair that comes first. */
function nextVisit(repairs: Repair[]): Repair | undefined {
  return repairs
    .filter((r) => r.status === "planned" && r.visitOn)
    .sort((a, b) => a.visitOn!.localeCompare(b.visitOn!))[0];
}

function VisitPanel({ visit }: { visit: Repair | undefined }) {
  const { panel } = useAppTheme();
  return (
    <View testID="next-visit" style={{ backgroundColor: panel.fill, borderRadius: 16, padding: 20, gap: 4 }}>
      <Text size="sm" weight="medium" style={{ color: panel.soft }}>{labels.home.nextVisit}</Text>
      <Text weight="bold" maxFontSizeMultiplier={BIG_TEXT_LIMIT} style={{ color: panel.text, fontSize: 24, lineHeight: 30 }}>
        {visit?.visitOn ? labels.longDate(visit.visitOn) : labels.home.noVisit}
      </Text>
      {visit ? <Text style={{ color: panel.soft }}>{labels.home.visit(visit.title, visit.room)}</Text> : null}
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { data, error, loading, refreshing, refresh, retry } = useResource(listRepairs);
  const open = data?.filter((r) => r.status !== "done") ?? [];

  return (
    <Page testID="home">
      <List
        testID="home-list"
        items={open.slice(0, 3).map(toItem)}
        renderRow={(item) => <RepairRow item={item} />}
        onItemPress={(item) => router.push(`/repairs/${encodeURIComponent(item.id)}`, { withAnchor: true })}
        loading={loading}
        loadingLabel={labels.repairs.loading}
        empty={error && !data ? <ErrorView error={error} onRetry={retry} /> : labels.home.open(0)}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={{ paddingBottom: 24 }}
        header={
          <View style={{ padding: GUTTER, paddingBottom: 8, gap: 24 }}>
            <Heading note={data && labels.home.open(open.length)} testID="home-heading">{labels.home.place}</Heading>
            {data ? <VisitPanel visit={nextVisit(data)} /> : null}
            {data ? <Subheading>{labels.home.newest}</Subheading> : null}
          </View>
        }
        footer={
          <View style={{ padding: GUTTER }}>
            <Button color="accent" size="lg" icon="square-pen" onPress={() => router.navigate("/report")} testID="home-report">
              {labels.home.report}
            </Button>
          </View>
        }
      />
    </Page>
  );
}
