import { useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type TextInput } from "react-native";
import { useRouter } from "expo-router";
import { Button, Card, Icon, Input, Text, Textarea } from "@particle-academy/react-native-fancy";
import { ApiError } from "@/api/client";
import { sendRepair, type NewRepair, type Repair } from "@/api/repairs";
import { Choice } from "@/components/Choice";
import { errorText } from "@/components/ErrorView";
import { GUTTER, Heading, Page } from "@/components/Page";
import { labels } from "@/labels";
import { check, EMPTY, FIELDS, fromServer, newKey, type Field, type FieldErrors } from "@/reportForm";
import { useAppTheme } from "@/theme/AppTheme";

const say = labels.report;
type InputRef = ComponentRef<typeof TextInput>;

function Sent({ repair, onAnother }: { repair: Repair; onAnother: () => void }) {
  const router = useRouter();
  const { mark } = useAppTheme();
  return (
    <Card size="lg" testID="report-sent">
      <Card.Body style={{ gap: 12, alignItems: "flex-start" }}>
        <Icon name="circle-check" size="xl" color={mark} />
        <View style={{ gap: 4 }} accessibilityLiveRegion="polite">
          <Text size="lg" weight="semibold" role="heading">{say.sent}</Text>
          <Text color="muted">{say.sentText(repair.title, repair.room)}</Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            color="accent"
            onPress={() => {
              onAnother();
              router.push(`/repairs/${encodeURIComponent(repair.id)}`, { withAnchor: true });
            }}
            testID="report-see"
          >
            {say.see}
          </Button>
          <Button onPress={onAnother} testID="report-another">{say.another}</Button>
        </View>
      </Card.Body>
    </Card>
  );
}

export default function Report() {
  const [report, setReport] = useState<NewRepair>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  /** Set while the last try to send did not work: the reason, in words. */
  const [notSent, setNotSent] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<Repair | null>(null);
  /** The last report that was sent, and its mark. */
  const last = useRef({ content: "", key: "" });
  const inputs = useRef<Partial<Record<Field, InputRef | null>>>({});
  const page = useRef<ComponentRef<typeof ScrollView>>(null);

  function startOver() {
    setReport(EMPTY);
    setErrors({});
    setNotSent(null);
    setSent(null);
    last.current = { content: "", key: "" };
  }

  function fail(reason: string, wrong: FieldErrors) {
    setErrors(wrong);
    setNotSent(reason);
    const first = FIELDS.find((field) => wrong[field]);
    if (first) inputs.current[first]?.focus();
    else page.current?.scrollTo({ y: 0 });
  }

  async function send() {
    const wrong = check(report);
    if (Object.keys(wrong).length > 0) return fail(say.checkFields, wrong);
    setErrors({});
    setNotSent(null);
    setSending(true);
    try {
      const repair = { ...report, title: report.title.trim(), room: report.room.trim(), email: report.email.trim() };
      // The same report keeps its mark. A changed one gets a new mark: with the old one, a server that
      // has the first version would answer with that, and the change would be lost.
      const content = JSON.stringify(repair);
      if (content !== last.current.content) last.current = { content, key: newKey() };
      setSent(await sendRepair(repair, last.current.key));
    } catch (reason) {
      const error = reason instanceof ApiError ? reason : new ApiError("unreadable");
      const { errors: marked, rest } = fromServer(error.fields);
      const words = Object.keys(marked).length > 0 ? [say.checkFields, rest] : [rest || errorText(error), say.kept];
      // Without an answer nobody knows whether the server has it.
      if (error.kind === "timeout" || error.kind === "offline" || error.kind === "unreadable") words.push(say.unknown);
      fail(words.filter(Boolean).join(" "), marked);
    } finally {
      setSending(false);
    }
  }

  const field = (name: Field) => ({
    value: report[name],
    onChange: (text: string) => {
      setReport((now) => ({ ...now, [name]: text }));
      setErrors((now) => ({ ...now, [name]: undefined }));
    },
    error: errors[name],
    disabled: sending,
    requiredLabel: labels.required,
    invalidLabel: labels.invalid,
    ref: (input: InputRef | null) => {
      inputs.current[name] = input;
    },
    testID: `report-${name}`,
  });

  return (
    <Page testID="report">
      {/* iOS moves the page by itself (automaticallyAdjustKeyboardInsets); Android needs the room made. */}
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={{ flex: 1 }}>
        <ScrollView
          ref={page}
          testID="report-page"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{ padding: GUTTER, gap: 20 }}
        >
          <Heading note={say.intro} testID="report-heading">{say.heading}</Heading>
          {sent ? (
            <Sent repair={sent} onAnother={startOver} />
          ) : (
            <>
              {notSent ? (
                <Card variant="muted" size="lg" testID="report-not-sent">
                  <Card.Body>
                    <View accessibilityLiveRegion="assertive" style={{ gap: 4 }}>
                      <Text weight="semibold" color="danger" role="heading">{say.notSent}</Text>
                      <Text testID="report-reason">{notSent}</Text>
                    </View>
                  </Card.Body>
                </Card>
              ) : null}
              <Input {...field("title")} label={say.title} description={say.titleHint} required returnKeyType="next" />
              <Input {...field("room")} label={say.room} required type="number" />
              <Textarea {...field("details")} label={say.details} required minRows={4} />
              <Input {...field("email")} label={say.email} description={say.emailHint} type="email" />
              <Choice
                label={say.when}
                options={[{ value: "normal", label: say.normal }, { value: "urgent", label: say.urgent }]}
                value={report.urgent ? "urgent" : "normal"}
                onChange={(value) => setReport((now) => ({ ...now, urgent: value === "urgent" }))}
                testID="report-when"
              />
              <Button color="accent" size="lg" icon="send" loading={sending} onPress={() => void send()} testID="report-send">
                {sending ? say.sending : notSent ? say.again : say.send}
              </Button>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
