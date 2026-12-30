import type { Repair } from "@/api/repairs";

export const REPAIRS: Repair[] = [
  { id: "1", title: "Heating stays cold", room: "109", details: "Cold since yesterday.", status: "new", urgent: true, reportedOn: "2026-05-04", visitOn: null },
  { id: "2", title: "Kitchen tap drips", room: "104", details: "One drop a second.", status: "planned", urgent: false, reportedOn: "2026-05-03", visitOn: "2026-05-11" },
  { id: "3", title: "Window does not close", room: "111", details: "It rains in.", status: "planned", urgent: true, reportedOn: "2026-05-02", visitOn: "2026-05-08" },
  { id: "4", title: "Doorbell is silent", room: "102", details: "Nobody hears it.", status: "done", urgent: false, reportedOn: "2026-04-20", visitOn: "2026-04-27" },
];

export type Answer = [status: number, body?: unknown] | "offline" | "never" | Promise<[number, unknown?]>;

/** In place of the network. `answer` can be replaced while a test runs; `calls` is what was asked. */
export function fakeServer(first: (method: string, path: string, body: unknown) => Answer) {
  const server = {
    answer: first,
    calls: [] as Array<{ method: string; url: string; body: any; headers: Record<string, string> }>,
  };
  globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const { method = "GET", signal } = init;
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    server.calls.push({ method, url, body, headers: init.headers as Record<string, string> });
    const answer = server.answer(method, url.replace(/^https?:[/][/][^/]+/, ""), body);
    if (answer === "offline") throw new TypeError("Network request failed");
    if (answer === "never") {
      return new Promise((_, fail) => signal!.addEventListener("abort", () => fail(new Error("Aborted"))));
    }
    const [status, json] = await answer;
    return { status, text: async () => (typeof json === "string" ? json : json === undefined ? "" : JSON.stringify(json)) };
  }) as unknown as typeof fetch;
  return server;
}

/** The answers of a server that has these repairs. */
export const withRepairs = (repairs: Repair[] = REPAIRS) => (method: string, path: string): Answer => {
  if (path === "/repairs" && method === "GET") return [200, repairs];
  const repair = repairs.find((r) => path === `/repairs/${r.id}`);
  return repair ? [200, repair] : [404];
};
