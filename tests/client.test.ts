import { ApiError, baseUrl, createClient } from "@/api/client";
import { fakeServer } from "./server";

const live = { release: "https://api.example.com/v1", dev: false };
const kindOf = (attempt: Promise<unknown>) => attempt.then(() => "no error", (e: ApiError) => (e instanceof ApiError ? e.kind : e));
const from = (address: Parameters<typeof baseUrl>[0]) => {
  try {
    return baseUrl(address);
  } catch (error) {
    return (error as ApiError).kind;
  }
};

describe("the address", () => {
  test("a release build takes https and refuses http", () => {
    expect(from({ release: "https://api.example.com", dev: false })).toBe("https://api.example.com");
    for (const release of ["http://api.example.com", "HTTP://api.example.com", " http://api.example.com", "http://localhost:4000", "http://192.168.0.10"]) {
      expect([release, from({ release, dev: false })]).toEqual([release, "insecure"]);
    }
  });

  test("a release build never falls back on the development address", () => {
    expect(from({ development: "http://localhost:4000", release: "", dev: false })).toBe("address");
    expect(from({ development: "https://dev.example.com", dev: false })).toBe("address");
  });

  test("development takes http", () => {
    expect(from({ development: "http://localhost:4000", release: "https://api.example.com", dev: true })).toBe("http://localhost:4000");
  });

  test("on a phone, localhost becomes the computer the app comes from", () => {
    const development = "http://localhost:4000/api";
    expect(from({ development, dev: true, devComputer: "192.168.0.10:8081" })).toBe("http://192.168.0.10:4000/api");
    expect(from({ development, dev: true, devComputer: "localhost:8081" })).toBe(development);
    expect(from({ development: "http://localhost.example.com", dev: true, devComputer: "192.168.0.10:8081" })).toBe("http://localhost.example.com");
    expect(from({ development: "http://10.0.0.5:4000", dev: true, devComputer: "192.168.0.10:8081" })).toBe("http://10.0.0.5:4000");
  });

  test("what is not a web address is refused", () => {
    for (const development of [undefined, "", "api.example.com", "ftp://example.com", "https://", "https:///x"]) {
      expect([development, from({ development, dev: true })]).toEqual([development, "address"]);
    }
  });

  test("a slash at the end does no harm", () => {
    expect(from({ release: "https://api.example.com/v1/", dev: false })).toBe("https://api.example.com/v1");
  });
});

describe("a request", () => {
  test("a refused address sends nothing", async () => {
    const server = fakeServer(() => [200, {}]);
    const api = createClient({ address: { release: "http://api.example.com", dev: false } });
    expect(await kindOf(api.post("/repairs", { title: "secret" }))).toBe("insecure");
    expect(server.calls).toHaveLength(0);
  });

  test("goes to the address with the method, the body and the headers", async () => {
    const server = fakeServer(() => [201, { id: "9" }]);
    const api = createClient({ address: live, headers: async () => ({ Authorization: "Bearer x" }) });
    await expect(api.post("/repairs", { title: "Tap" }, { "Idempotency-Key": "k" })).resolves.toEqual({ id: "9" });
    expect(server.calls).toEqual([{
      method: "POST", url: "https://api.example.com/v1/repairs", body: { title: "Tap" },
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer x", "Idempotency-Key": "k" },
    }]);
  });

  test("an answer without a body is fine", async () => {
    fakeServer(() => [204]);
    await expect(createClient({ address: live }).delete("/repairs/1")).resolves.toBeUndefined();
  });

  test.each([[404, "notFound"], [401, "refused"], [403, "refused"], [409, "refused"], [500, "server"], [503, "server"], [302, "refused"]])(
    "status %i is the error %s",
    async (status, kind) => {
      fakeServer(() => [status, "<html>no</html>"]);
      expect(await kindOf(createClient({ address: live }).get("/repairs"))).toBe(kind);
    },
  );

  test("no connection, and an answer that is not JSON", async () => {
    const server = fakeServer(() => "offline");
    const api = createClient({ address: live });
    expect(await kindOf(api.get("/repairs"))).toBe("offline");
    server.answer = () => [200, "<html>Sign in to the wifi</html>"];
    expect(await kindOf(api.get("/repairs"))).toBe("unreadable");
  });

  test("the server's words per field, as text or as a list", async () => {
    fakeServer(() => [422, { errors: { room: "There is no room 999", title: ["Too short", "Too vague"], odd: 3 } }]);
    const error = await createClient({ address: live }).post("/repairs", {}).catch((e: ApiError) => e) as ApiError;
    expect(error.kind).toBe("invalid");
    expect(error.fields).toEqual({ room: "There is no room 999", title: "Too short" });
  });

  test("gives up after the timeout, and not before", async () => {
    jest.useFakeTimers();
    try {
      const server = fakeServer(() => "never");
      let result: unknown = "waiting";
      void kindOf(createClient({ address: live, timeout: 5000 }).get("/repairs")).then((kind) => (result = kind));
      await jest.advanceTimersByTimeAsync(4900);
      expect([server.calls.length, result]).toEqual([1, "waiting"]);
      await jest.advanceTimersByTimeAsync(200);
      expect(result).toBe("timeout");
    } finally {
      jest.useRealTimers();
    }
  });
});

/** The app's own client, with what app.json and the build say. */
describe("the app's client", () => {
  const appClient = (dev: boolean, apiUrl: unknown) => {
    let api!: ReturnType<typeof createClient>;
    const was = __DEV__;
    jest.isolateModules(() => {
      jest.doMock("expo-constants", () => ({ __esModule: true, default: { expoConfig: { extra: { apiUrl }, hostUri: "192.168.0.10:8081" } } }));
      (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
      api = require("@/api").api;
    });
    (globalThis as { __DEV__?: boolean }).__DEV__ = was;
    return api;
  };
  const kind = (attempt: Promise<unknown>) => attempt.then(() => "sent", (e: { kind: string }) => e.kind);

  test("a release build refuses http and sends nothing", async () => {
    const server = fakeServer(() => [200, []]);
    expect(await kind(appClient(false, { development: "http://localhost:4000", release: "http://api.example.com" }).get("/repairs"))).toBe("insecure");
    expect(await kind(appClient(false, { development: "http://localhost:4000", release: "" }).get("/repairs"))).toBe("address");
    expect(server.calls).toHaveLength(0);
    expect(await kind(appClient(false, { release: "https://api.example.com" }).get("/repairs"))).toBe("sent");
    expect(server.calls[0]!.url).toBe("https://api.example.com/repairs");
  });

  test("a development build asks the computer it comes from", async () => {
    const server = fakeServer(() => [200, []]);
    expect(await kind(appClient(true, { development: "http://localhost:4000", release: "" }).get("/repairs"))).toBe("sent");
    expect(server.calls[0]!.url).toBe("http://192.168.0.10:4000/repairs");
  });
});
