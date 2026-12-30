import type { ApiErrorKind } from "@/api/client";
import type { RepairStatus } from "@/api/repairs";

/**
 * Every word the app shows. To translate it, write a second object of the type `Labels` and
 * choose between the two where `labels` is set, at the end of this file.
 */
const en = {
  tabs: { home: "Home", repairs: "Repairs", report: "Report", settings: "Settings" },

  home: {
    place: "Linden House",
    open: (n: number) => (n === 0 ? "Nothing is waiting for repair" : n === 1 ? "1 repair is open" : `${n} repairs are open`),
    nextVisit: "Next visit",
    visit: (title: string, room: string) => `${title}, room ${room}`,
    noVisit: "No visit is planned",
    newest: "Newest reports",
    report: "Report a repair",
  },

  repairs: {
    heading: "Repairs",
    loading: "Loading the repairs",
    empty: "No repairs yet. What you report shows up here.",
    emptyFiltered: "No repairs with this filter.",
    count: (n: number) => (n === 1 ? "1 repair" : `${n} repairs`),
    meta: (room: string, reported: string) => `Room ${room}, reported ${reported}`,
    urgent: "Urgent",
    filter: "Filter",
    filterOn: (n: number) => `Filter, ${n} on`,
    filterTitle: "Show repairs",
    status: "Status",
    all: "All",
    onlyUrgent: "Only urgent",
    clear: "Clear",
    show: (n: number) => (n === 1 ? "Show 1 repair" : `Show ${n} repairs`),
    old: "This list may be out of date.",
  },

  status: { new: "New", planned: "Planned", done: "Done" } satisfies Record<RepairStatus, string>,

  repair: {
    heading: "Repair",
    loading: "Loading the repair",
    room: "Room",
    reported: "Reported",
    visit: "Visit",
    noVisit: "Not planned yet",
    details: "What is wrong",
    finish: "Mark as done",
    delete: "Delete this repair",
    deleteTitle: "Delete this repair?",
    deleteText: (title: string) => `"${title}" is removed for everyone. This cannot be undone.`,
    deleteYes: "Delete",
    deleteNo: "Keep it",
    notDone: "That did not work.",
  },

  report: {
    heading: "Report a repair",
    intro: "Say what is broken and where. The caretaker sees it at once.",
    title: "What is broken?",
    titleHint: "A few words, for example: tap drips",
    room: "Room number",
    details: "Describe it",
    email: "Your email",
    emailHint: "Only if you want an answer",
    when: "How soon?",
    normal: "It can wait",
    urgent: "Urgent",
    send: "Send the report",
    sending: "Sending",
    needTitle: "Say in a few words what is broken",
    needRoom: "Fill in the room number",
    needDetails: "Describe what is wrong",
    badEmail: "This is not an email address",
    notSent: "Not sent",
    kept: "What you wrote is still here.",
    checkFields: "Look at the fields marked below.",
    unknown: "It may have arrived all the same. Sending it again unchanged is safe: it is not counted twice. If you change it, it counts as a new report.",
    again: "Try again",
    sent: "Report sent",
    sentText: (title: string, room: string) => `"${title}" in room ${room} is on the list.`,
    see: "See the report",
    another: "Report something else",
  },

  settings: {
    heading: "Settings",
    look: "Look",
    system: "Same as the phone",
    light: "Light",
    dark: "Dark",
    lasts: "Your choice lasts until the app is closed.",
    about: "About",
    version: (name: string, version: string) => `${name}, version ${version}`,
    exampleData: "This app shows example data.",
  },

  errors: {
    title: "This did not load",
    retry: "Try again",
    kind: {
      address: "The app does not know which server to ask.",
      insecure: "The server's address is not secure (https), so nothing was sent.",
      offline: "No connection to the server. Check your internet connection.",
      timeout: "The server took too long to answer.",
      invalid: "The server did not accept this.",
      notFound: "This is not there any more.",
      refused: "The server refused this.",
      server: "The server has a problem. Try again later.",
      unreadable: "The server's answer could not be read.",
    } satisfies Record<ApiErrorKind, string>,
    /** Under the message, in development only. */
    dev: {
      address: "Set extra.apiUrl in app.json.",
      insecure: "Use https in extra.apiUrl.release.",
      offline: "Is the example backend running? npm run backend",
    } satisfies Partial<Record<ApiErrorKind, string>> as Partial<Record<ApiErrorKind, string>>,
  },

  back: "Back",
  close: "Close",
  required: "required",
  invalid: "invalid",

  /** "4 May" from "2026-05-04". */
  date: (day: string) => {
    const [year, month, date] = day.split("-").map(Number) as [number, number, number];
    return new Date(year, month - 1, date).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  },
  /** "Monday 4 May" */
  longDate: (day: string) => {
    const [year, month, date] = day.split("-").map(Number) as [number, number, number];
    return new Date(year, month - 1, date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  },
};

export type Labels = typeof en;

export const labels: Labels = en;
