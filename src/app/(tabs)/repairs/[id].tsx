import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Card, Sheet, Text } from "@particle-academy/react-native-fancy";
import { ApiError } from "@/api/client";
import { deleteRepair, finishRepair, getRepair } from "@/api/repairs";
import { useResource } from "@/api/useResource";
import { ErrorView, errorText } from "@/components/ErrorView";
import { GUTTER, Heading } from "@/components/Page";
import { StatusMark } from "@/components/RepairRow";
import { labels } from "@/labels";
import { useAppTheme } from "@/theme/AppTheme";

function Fact({ name, children }: { name: string; children: string }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 16 }}>
      <Text color="muted">{name}</Text>
      <Text weight="medium">{children}</Text>
    </View>
  );
}

export default function RepairDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { data: repair, error, loading, refreshing, refresh, retry } = useResource(() => getRepair(id));
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<"finish" | "delete" | null>(null);
  const [failed, setFailed] = useState<ApiError | null>(null);

  async function act(what: "finish" | "delete") {
    setBusy(what);
    setFailed(null);
    try {
      if (what === "finish") {
        await finishRepair(id);
        refresh();
      } else {
        await deleteRepair(id);
        setAsking(false);
        router.back();
      }
    } catch (reason) {
      setAsking(false);
      setFailed(reason instanceof ApiError ? reason : new ApiError("unreadable"));
    } finally {
      setBusy(null);
    }
  }

  if (!repair) {
    return (
      <View testID="repair" style={{ flex: 1, justifyContent: "center", padding: 24 }}>
        {error && !loading ? (
          <ErrorView error={error} onRetry={retry} />
        ) : (
          <ActivityIndicator accessibilityLabel={labels.repair.loading} color={colors["text-muted"]} testID="repair-loading" />
        )}
      </View>
    );
  }

  return (
    <>
      <ScrollView
        testID="repair"
        contentContainerStyle={{ padding: GUTTER, paddingTop: 8, gap: 20, paddingLeft: GUTTER + insets.left, paddingRight: GUTTER + insets.right }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors["text-muted"]} />}
      >
        <View style={{ gap: 8 }}>
          <Heading testID="repair-heading">{repair.title}</Heading>
          <View testID="repair-status"><StatusMark status={repair.status} /></View>
        </View>
        <Card size="lg">
          <Card.Body style={{ gap: 12 }}>
            <Fact name={labels.repair.room}>{repair.room}</Fact>
            <Fact name={labels.repair.reported}>{labels.date(repair.reportedOn)}</Fact>
            <Fact name={labels.repair.visit}>{repair.visitOn ? labels.longDate(repair.visitOn) : labels.repair.noVisit}</Fact>
          </Card.Body>
        </Card>
        <Card size="lg">
          <Card.Body style={{ gap: 6 }}>
            <Text weight="semibold" role="heading">{labels.repair.details}</Text>
            <Text>{repair.details}</Text>
          </Card.Body>
        </Card>
        {failed ? (
          <View testID="repair-failed" accessibilityLiveRegion="polite">
            <Text color="danger">{`${labels.repair.notDone} ${errorText(failed)}`}</Text>
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          {repair.status === "done" ? null : (
            <Button color="accent" size="lg" icon="check" loading={busy === "finish"} onPress={() => void act("finish")} testID="repair-finish">
              {labels.repair.finish}
            </Button>
          )}
          <Button variant="ghost" color="danger" icon="trash-2" onPress={() => setAsking(true)} testID="repair-delete">
            {labels.repair.delete}
          </Button>
        </View>
      </ScrollView>

      <Sheet open={asking} onOpenChange={setAsking} insets={insets} testID="delete-sheet">
        <Sheet.Header closeLabel={labels.close}>{labels.repair.deleteTitle}</Sheet.Header>
        <Sheet.Body><Text>{labels.repair.deleteText(repair.title)}</Text></Sheet.Body>
        <Sheet.Footer>
          <Button onPress={() => setAsking(false)} testID="delete-no">{labels.repair.deleteNo}</Button>
          <Button color="danger" loading={busy === "delete"} onPress={() => void act("delete")} testID="delete-yes">{labels.repair.deleteYes}</Button>
        </Sheet.Footer>
      </Sheet>
    </>
  );
}
