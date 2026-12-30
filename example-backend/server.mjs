// EXAMPLE DATA, FOR DEVELOPMENT ONLY. A stand-in for your own backend, so that the app has
// something to show. The people, rooms and repairs are made up, everything is in memory and
// gone when it stops, and there is no sign-in. Never put it on the internet.
//
//   npm run backend                 on http://localhost:4000
//   npm run backend -- --slow       every answer takes 3 seconds
//   npm run backend -- --empty      starts without repairs
//   npm run backend -- --broken     every answer is status 500
//
// What your own backend has to answer is in AGENTS.md, "Connect your backend".
import { createServer } from "node:http";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DAY = 86_400_000;
const day = (fromToday) => new Date(Date.now() + fromToday * DAY).toISOString().slice(0, 10);
const ROOMS = Array.from({ length: 12 }, (_, i) => String(101 + i));

const examples = () => [
  { title: "Kitchen tap drips", room: "104", status: "planned", urgent: false, reportedOn: day(-3), visitOn: day(2),
    details: "The cold tap drips day and night, about one drop a second. Closing it harder does not help." },
  { title: "Heating stays cold", room: "109", status: "new", urgent: true, reportedOn: day(-1), visitOn: null,
    details: "The radiator under the window has been cold since yesterday morning. The one in the hall is warm." },
  { title: "Hallway light flickers", room: "101", status: "new", urgent: false, reportedOn: day(-2), visitOn: null,
    details: "The second lamp from the door goes on and off in the evening." },
  { title: "Window does not close", room: "111", status: "planned", urgent: true, reportedOn: day(-5), visitOn: day(1),
    details: "The left window in the bedroom stops a hand's width before it closes, and it rains in." },
  { title: "Loose door handle", room: "106", status: "new", urgent: false, reportedOn: day(-6), visitOn: null,
    details: "The handle on the inside of the front door turns without opening it." },
  { title: "Doorbell is silent", room: "102", status: "done", urgent: false, reportedOn: day(-16), visitOn: day(-9),
    details: "Nobody hears the bell. The button lights up, but nothing sounds." },
  { title: "Shower drain is slow", room: "107", status: "done", urgent: false, reportedOn: day(-21), visitOn: day(-14),
    details: "After five minutes the water stands two centimetres high." },
];

/** `(request, response) => void`, with its own data. `empty`, `slow` and `broken` are for looking at those states. */
export function exampleBackend({ empty = false, slow = false, broken = false } = {}) {
  let last = 0;
  const repairs = empty ? [] : examples().map((repair) => ({ id: String(++last), ...repair }));
  const sent = new Map();

  function answer(method, path, body, key) {
    const id = path.match(/^[/]repairs[/]([^/]+)$/)?.[1];
    if (path === "/repairs" && method === "GET") {
      return [200, repairs.toSorted((a, b) => b.reportedOn.localeCompare(a.reportedOn) || Number(b.id) - Number(a.id))];
    }
    if (path === "/repairs" && method === "POST") {
      if (key && sent.has(key)) return [201, sent.get(key)];
      const text = (name) => (typeof body?.[name] === "string" ? body[name].trim() : "");
      const errors = {};
      if (!text("title")) errors.title = "Say in a few words what is broken";
      if (!ROOMS.includes(text("room"))) errors.room = `There is no room ${text("room") || "without a number"}. Rooms are ${ROOMS[0]} to ${ROOMS.at(-1)}.`;
      if (!text("details")) errors.details = "Describe what is wrong";
      if (Object.keys(errors).length > 0) return [422, { errors }];
      const repair = {
        id: String(++last), title: text("title"), room: text("room"), details: text("details"),
        status: "new", urgent: body.urgent === true, reportedOn: day(0), visitOn: null,
      };
      repairs.push(repair);
      if (key) sent.set(key, repair);
      return [201, repair];
    }
    const at = repairs.findIndex((repair) => repair.id === id);
    if (at < 0) return [404, { message: "There is no such repair" }];
    if (method === "GET") return [200, repairs[at]];
    if (method === "PATCH" && body?.status === "done") return [200, Object.assign(repairs[at], { status: "done" })];
    if (method === "DELETE") {
      repairs.splice(at, 1);
      return [204];
    }
    return [405, { message: "This is not possible here" }];
  }

  return async (request, response) => {
    const reply = ([status, json]) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(json === undefined ? undefined : JSON.stringify(json));
    };
    try {
      let text = "";
      for await (const part of request) {
        text += part;
        if (text.length > 100_000) return reply([413, { message: "Too long" }]);
      }
      if (slow) await new Promise((done) => setTimeout(done, 3000));
      if (broken) return reply([500, { message: "Broken on purpose" }]);
      let body;
      try {
        body = text ? JSON.parse(text) : undefined;
      } catch {
        return reply([400, { message: "This is not JSON" }]);
      }
      reply(answer(request.method, new URL(request.url, "http://localhost").pathname, body, request.headers["idempotency-key"]));
    } catch {
      if (!response.headersSent) reply([500, { message: "The example backend failed" }]);
    }
  };
}

/** Starts it for every device on your network, so that a phone can reach it too. */
export function listen(options = {}, port = Number(process.env.PORT ?? 4000)) {
  const server = createServer(exampleBackend(options));
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, () => {
      console.log(`Example backend, made-up data, development only: http://localhost:${server.address().port}`);
      done(server);
    });
  });
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const has = (flag) => process.argv.includes(`--${flag}`);
  try {
    await listen({ empty: has("empty"), slow: has("slow"), broken: has("broken") });
  } catch (error) {
    console.error(error.code === "EADDRINUSE" ? "Port 4000 is taken: the example backend may be running already." : error);
    process.exit(1);
  }
}
