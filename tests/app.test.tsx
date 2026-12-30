import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { userEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import { StyleSheet, TextInput } from "react-native";
import { labels } from "@/labels";
import { page } from "@/theme/brand";
import { fakeServer, REPAIRS, withRepairs } from "./server";

// Jest's Expo gives no app.json to a test with the router, so it is handed over here.
jest.mock("expo-constants", () => {
  const { default: real } = jest.requireActual("expo-constants");
  return { __esModule: true, default: Object.create(real, { expoConfig: { value: require("../app.json").expo } }) };
});

// The whole app in memory: its real screens and navigation, with a made-up server.
const open = (initialUrl: string) => renderRouter("./src/app", { initialUrl });
const see = (id: string) => screen.findByTestId(id);
// As a finger does it, on the native view: fireEvent.press also finds a handler that the view no longer has.
const press = async (id: string) => userEvent.press(await see(id));
const type = async (id: string, text: string) => fireEvent.changeText(await see(id), text);
const rows = () => screen.queryAllByTestId(/^repairs-list-item-/).map((row) => row.props.testID.replace(/.*-/, ""));

describe("Home", () => {
  test("the open repairs, and the visit that comes first", async () => {
    fakeServer(withRepairs());
    await open("/");
    expect(await see("home-heading-note")).toHaveTextContent("3 repairs are open");
    expect(await see("next-visit")).toHaveTextContent(/Friday 8 May.*Window does not close, room 111/);
  });

  test("a row opens the repair, with the list under it", async () => {
    fakeServer(withRepairs());
    await open("/");
    await press("home-list-item-2");
    expect(await see("repair-heading")).toHaveTextContent("Kitchen tap drips");
    expect(screen).toHavePathname("/repairs/2");
    await act(async () => router.back());
    expect(screen).toHavePathname("/repairs");
  });

  test("the button goes to the form", async () => {
    fakeServer(withRepairs());
    await open("/");
    await press("home-report");
    expect(await see("report-title")).toBeOnTheScreen();
  });
});

describe("the list", () => {
  test("loading, then the rows", async () => {
    let arrive!: (answer: [number, unknown]) => void;
    fakeServer(() => new Promise((done) => (arrive = done)));
    await open("/repairs");
    expect(await see("repairs-list-loading")).toBeOnTheScreen();
    expect(screen.queryByTestId("repairs-list-empty")).toBeNull();
    await act(async () => arrive([200, REPAIRS]));
    await waitFor(() => expect(rows()).toEqual(["1", "2", "3", "4"]));
    expect(screen.queryByTestId("repairs-list-loading")).toBeNull();
    expect(screen.getByTestId("repairs-list-item-1").props.accessibilityLabel).toBe("Heating stays cold, New, Urgent, Room 109, reported 4 May");
  });

  test("nothing there", async () => {
    fakeServer(withRepairs([]));
    await open("/repairs");
    expect(await see("repairs-list-empty")).toHaveTextContent(labels.repairs.empty);
    expect(screen.queryByTestId("filter")).toBeNull();
  });

  test("an error, and the retry button brings the rows", async () => {
    const server = fakeServer(() => [500]);
    await open("/repairs");
    expect(await see("error-text")).toHaveTextContent(labels.errors.kind.server);
    server.answer = withRepairs();
    await press("error-retry");
    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(screen.queryByTestId("error")).toBeNull();
  });

  test("pull to refresh; when that fails the rows stay, and the page says they may be old", async () => {
    const server = fakeServer(withRepairs());
    await open("/repairs");
    await waitFor(() => expect(rows()).toHaveLength(4));
    const pull = () => act(async () => screen.getByTestId("repairs-list").props.refreshControl.props.onRefresh());
    server.answer = withRepairs(REPAIRS.slice(0, 2));
    await pull();
    await waitFor(() => expect(rows()).toEqual(["1", "2"]));
    server.answer = () => "offline";
    await pull();
    expect(await see("repairs-old")).toHaveTextContent(/No connection.*out of date/);
    expect(rows()).toEqual(["1", "2"]);
  });

  test("the filter sheet", async () => {
    fakeServer(withRepairs());
    await open("/repairs");
    await press("filter");
    await press("filter-status-planned");
    expect(rows()).toEqual(["2", "3"]);
    await press("filter-urgent");
    expect(await see("filter-show")).toHaveTextContent("Show 1 repair");
    await press("filter-show");
    expect(rows()).toEqual(["3"]);
    expect(await see("filter")).toHaveTextContent("Filter, 2 on");
    await press("filter");
    await press("filter-status-done");
    expect(await see("repairs-list-empty")).toHaveTextContent(labels.repairs.emptyFiltered);
    await press("filter-clear");
    expect(rows()).toHaveLength(4);
  });
});

describe("one repair", () => {
  test("opens from the list and shows what is known", async () => {
    fakeServer(withRepairs());
    await open("/repairs");
    await press("repairs-list-item-2");
    expect(await see("repair-heading")).toHaveTextContent("Kitchen tap drips");
    expect(await see("repair")).toHaveTextContent(/Planned.*104.*3 May.*Monday 11 May.*One drop a second/);
  });

  test("one that is gone says so", async () => {
    fakeServer(withRepairs());
    await open("/repairs/77");
    expect(await see("error-text")).toHaveTextContent(labels.errors.kind.notFound);
  });

  test("is deleted only after the question is answered", async () => {
    const server = fakeServer(withRepairs());
    await open("/repairs");
    await press("repairs-list-item-2");
    await press("repair-delete");
    expect(await see("delete-sheet")).toHaveTextContent(/Kitchen tap drips.*cannot be undone/);
    await press("delete-no");
    expect(server.calls.filter((c) => c.method === "DELETE")).toHaveLength(0);
    await press("repair-delete");
    server.answer = (method, path) => (method === "DELETE" ? [204] : withRepairs(REPAIRS.filter((r) => r.id !== "2"))(method, path));
    await press("delete-yes");
    await waitFor(() => expect(screen).toHavePathname("/repairs"));
    await waitFor(() => expect(rows()).toEqual(["1", "3", "4"]));
    expect(server.calls.filter((c) => c.method === "DELETE").map((c) => c.url)).toEqual([expect.stringMatching(/[/]repairs[/]2$/)]);
  });

  test("when deleting fails it stays, and says why", async () => {
    const server = fakeServer(withRepairs());
    await open("/repairs/2");
    await press("repair-delete");
    server.answer = (method, path) => (method === "DELETE" ? [500] : withRepairs()(method, path));
    await press("delete-yes");
    expect(await see("repair-failed")).toHaveTextContent(/did not work.*server has a problem/);
    expect(screen).toHavePathname("/repairs/2");
  });

  test("mark as done", async () => {
    const server = fakeServer(withRepairs());
    await open("/repairs/2");
    await see("repair-finish");
    const done = REPAIRS.map((r) => (r.id === "2" ? { ...r, status: "done" as const } : r));
    server.answer = withRepairs(done);
    await press("repair-finish");
    await waitFor(() => expect(screen.getByTestId("repair-status")).toHaveTextContent("Done"));
    expect(server.calls.find((c) => c.method === "PATCH")!.body).toEqual({ status: "done" });
    expect(screen.queryByTestId("repair-finish")).toBeNull();
  });
});

test("a finished repair is not called urgent, in the row nor by a screen reader", async () => {
  fakeServer(withRepairs([{ ...REPAIRS[0]!, status: "done" }]));
  await open("/repairs");
  const row = await see("repairs-list-item-1");
  expect(row).not.toHaveTextContent(/Urgent/);
  expect(row.props.accessibilityLabel).toBe("Heating stays cold, Done, Room 109, reported 4 May");
});

describe("the form", () => {
  const fill = async () => {
    await type("report-title", " Lamp is broken ");
    await type("report-room", "103");
    await type("report-details", "It stays dark");
  };
  const made = { ...REPAIRS[0]!, id: "9", title: "Lamp is broken", room: "103" };
  const posts = (server: ReturnType<typeof fakeServer>) => server.calls.filter((c) => c.method === "POST");

  test("what is missing is said at each field, and nothing is sent", async () => {
    const server = fakeServer(withRepairs());
    await open("/report");
    await type("report-title", "Lamp");
    await type("report-email", "me at home");
    const cursor = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus;
    cursor.mockClear();
    await press("report-send");
    expect(cursor.mock.contexts.map((input) => input.props.testID)).toEqual(["report-room"]);
    await type("report-title", "");
    await press("report-send");
    for (const [name, words] of [["title", labels.report.needTitle], ["room", labels.report.needRoom], ["details", labels.report.needDetails], ["email", labels.report.badEmail]]) {
      expect(await see(`report-${name}-error`)).toHaveTextContent(words!);
    }
    expect(await see("report-not-sent")).toHaveTextContent(/Not sent.*fields marked/);
    expect(posts(server)).toHaveLength(0);
    await type("report-title", "Lamp");
    expect(screen.queryByTestId("report-title-error")).toBeNull();
    expect(await see("report-room-error")).toBeOnTheScreen();
  });

  test("sends what was filled in, and says that it is sent", async () => {
    const server = fakeServer((method, path) => (method === "POST" ? [201, made] : withRepairs([made, ...REPAIRS])(method, path)));
    await open("/report");
    await fill();
    await press("report-when-urgent");
    await press("report-send");
    expect(await see("report-sent")).toHaveTextContent(/Report sent.*Lamp is broken.*room 103/);
    expect(posts(server)[0]!.body).toEqual({ title: "Lamp is broken", room: "103", details: "It stays dark", email: "", urgent: true });
    await press("report-see");
    expect(await see("repair-heading")).toHaveTextContent("Lamp is broken");
  });

  test("the server's words stand at their field", async () => {
    fakeServer((method) => (method === "POST" ? [422, { errors: { room: "There is no room 103", building: "The building is closed" } }] : [200, []]));
    await open("/report");
    await fill();
    await press("report-send");
    expect(await see("report-room-error")).toHaveTextContent("There is no room 103");
    expect(await see("report-reason")).toHaveTextContent(/fields marked.*building is closed/);
    expect((await see("report-title")).props.value).toBe(" Lamp is broken ");
  });

  test("not sent: says so, keeps the text, and the second try has the same mark", async () => {
    const server = fakeServer((method) => (method === "POST" ? "offline" : [200, []]));
    await open("/report");
    await fill();
    await press("report-send");
    expect(await see("report-not-sent")).toHaveTextContent(/Not sent.*No connection.*still here.*not counted twice/);
    expect((await see("report-details")).props.value).toBe("It stays dark");
    server.answer = (method) => (method === "POST" ? [201, made] : [200, []]);
    expect(await see("report-send")).toHaveTextContent("Try again");
    await press("report-send");
    await see("report-sent");
    const keys = posts(server).map((c) => c.headers["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);

    await press("report-another");
    expect((await see("report-title")).props.value).toBe("");
    await fill();
    await press("report-send");
    await see("report-sent");
    expect(posts(server)[2]!.headers["Idempotency-Key"]).not.toBe(keys[0]);
  });

  test("a report that was changed after a failed try has a new mark, so the server cannot answer with the old one", async () => {
    const server = fakeServer((method) => (method === "POST" ? "offline" : [200, []]));
    await open("/report");
    await fill();
    await press("report-send");
    await see("report-not-sent");
    await type("report-details", "It stays dark, and it smells burnt");
    await press("report-send");
    await waitFor(() => expect(posts(server)).toHaveLength(2));
    await see("report-not-sent");
    await press("report-when-urgent");
    await press("report-send");
    await waitFor(() => expect(posts(server)).toHaveLength(3));
    expect(new Set(posts(server).map((c) => c.headers["Idempotency-Key"])).size).toBe(3);
  });

  test("while it is on its way it cannot be sent again", async () => {
    let arrive!: (answer: [number, unknown]) => void;
    const server = fakeServer((method) => (method === "POST" ? new Promise((done) => (arrive = done)) : [200, []]));
    await open("/report");
    await fill();
    await press("report-send");
    const button = await see("report-send");
    expect(button).toHaveTextContent("Sending");
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await press("report-send");
    expect(posts(server)).toHaveLength(1);
    await act(async () => arrive([201, made]));
    await see("report-sent");
  });
});

describe("Settings", () => {
  test("light, dark, and the same as the phone", async () => {
    fakeServer(withRepairs());
    await open("/settings");
    const colour = () => StyleSheet.flatten(screen.getByTestId("settings").props.style).backgroundColor;
    expect((await see("theme-item-system")).props.accessibilityState).toEqual({ selected: true });
    await press("theme-item-dark");
    expect(colour()).toBe(page.dark);
    expect((await see("theme-item-dark")).props.accessibilityState).toEqual({ selected: true });
    await press("theme-item-light");
    expect(colour()).toBe(page.light);
  });
});
