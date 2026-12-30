import { spawn, type ChildProcess } from "node:child_process";
import { request } from "node:http";
import { createClient, type ApiError } from "@/api/client";
import type { Repair } from "@/api/repairs";

// The real example backend in a process of its own, asked by the app's real client.
let backend: ChildProcess;
let api: ReturnType<typeof createClient>;

async function start(...flags: string[]) {
  backend = spawn(process.execPath, ["example-backend/server.mjs", ...flags], { env: { ...process.env, PORT: "0" } });
  const port = await new Promise<string>((done, fail) => {
    backend.stdout!.on("data", (text) => done(String(text).match(/localhost:(\d+)/)![1]!));
    backend.stderr!.on("data", (text) => fail(new Error(String(text))));
  });
  api = createClient({ address: { development: `http://localhost:${port}`, dev: true } });
}

beforeAll(() => {
  // Jest has React Native's fetch, which needs a phone. This one is Node's http.
  globalThis.fetch = ((url: string, init: RequestInit) =>
    new Promise((done, fail) => {
      const ask = request(url, { method: init.method, headers: init.headers as Record<string, string> }, (answer) => {
        let text = "";
        answer.on("data", (part) => (text += part));
        answer.on("end", () => done({ status: answer.statusCode, text: async () => text }));
      });
      ask.on("error", fail);
      ask.end(init.body as string | undefined);
    })) as unknown as typeof fetch;
});
afterEach(() => backend.kill());

const report = { title: "Lamp is broken", room: "103", details: "It stays dark", email: "", urgent: true };

test("list, open, finish and delete", async () => {
  await start();
  const all = await api.get<Repair[]>("/repairs");
  expect(all.length).toBeGreaterThan(4);
  expect(all.map((r) => r.reportedOn)).toEqual(all.map((r) => r.reportedOn).sort().reverse());
  const first = all[0]!;
  expect(await api.get(`/repairs/${first.id}`)).toEqual(first);
  expect(await api.patch(`/repairs/${first.id}`, { status: "done" })).toEqual({ ...first, status: "done" });
  await api.delete(`/repairs/${first.id}`);
  expect((await api.get<Repair[]>("/repairs")).map((r) => r.id)).not.toContain(first.id);
  await expect(api.get(`/repairs/${first.id}`)).rejects.toMatchObject({ kind: "notFound" });
});

test("a new report is in the list, once, also when it is sent twice", async () => {
  await start("--empty");
  expect(await api.get("/repairs")).toEqual([]);
  const made = await api.post<Repair>("/repairs", report, { "Idempotency-Key": "a" });
  expect(made).toMatchObject({ title: "Lamp is broken", room: "103", status: "new", urgent: true });
  expect(await api.post("/repairs", report, { "Idempotency-Key": "a" })).toEqual(made);
  expect(await api.get("/repairs")).toEqual([made]);
});

test("a room that does not exist is refused at its field", async () => {
  await start();
  const error = (await api.post("/repairs", { ...report, room: "999" }).catch((e: ApiError) => e)) as ApiError;
  expect(error).toMatchObject({ kind: "invalid", status: 422 });
  expect(Object.keys(error.fields)).toEqual(["room"]);
  expect(error.fields.room).toContain("no room 999");
});

test("--broken shows the server error", async () => {
  await start("--broken");
  await expect(api.get("/repairs")).rejects.toMatchObject({ kind: "server", status: 500 });
});
