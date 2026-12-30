// Works the installed app on a running Android emulator, with adb alone:
//
//   node .github/device/android.mjs <app.apk> <app-http.apk> <folder with certificates> <folder for screenshots and logs>
//
// Every check starts the app afresh, so one failure does not cause the next.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = "com.example.helloworld";
const [apk, httpApk, certificates, out] = process.argv.slice(2);
if (!out) {
  console.error("Usage: node .github/device/android.mjs <app.apk> <app-http.apk> <certificates> <output folder>");
  process.exit(2);
}
mkdirSync(out, { recursive: true });

const adbRaw = (...args) => execFileSync("adb", args, { maxBuffer: 1 << 28, timeout: 180_000, stdio: ["ignore", "pipe", "pipe"] });
const adb = (...args) => adbRaw(...args).toString("utf8");
const sh = (command) => adb("shell", command);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function must(ok, message) {
  if (!ok) throw new Error(message);
}

// ---- What is on the screen -------------------------------------------------

const ENTITY = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };
const plain = (s) => s.replace(/&(amp|lt|gt|quot|apos);/g, (e) => ENTITY[e]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** The accessibility tree of the window in front, as a flat list with parents. A text with a " in it is written between ' marks. */
function parse(xml) {
  const nodes = [];
  const stack = [];
  for (const [tag, close, attributes, empty] of xml.matchAll(/<(\/?)node\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
    if (close) {
      stack.pop();
      continue;
    }
    const a = Object.fromEntries([...attributes.matchAll(/([\w-]+)=(?:"([^"]*)"|'([^']*)')/g)].map(([, k, v, w]) => [k, plain(v ?? w)]));
    const [left, top, right, bottom] = (a.bounds.match(/-?\d+/g) ?? []).map(Number);
    must(bottom !== undefined, `A node without bounds: ${tag}`);
    const node = {
      id: a["resource-id"].replace(/^.*:id\//, ""), role: a.class.replace(/^.*\./, ""), text: a.text, desc: a["content-desc"],
      enabled: a.enabled === "true", selected: a.selected === "true", clickable: a.clickable === "true",
      left, top, right, bottom, width: right - left, height: bottom - top, parent: stack.at(-1) ?? null, children: [],
    };
    node.parent?.children.push(node);
    nodes.push(node);
    if (!empty) stack.push(node);
  }
  return nodes;
}

let lastDump = "";
async function dump() {
  for (let i = 0; ; i++) {
    try {
      sh("rm -f /sdcard/w.xml; uiautomator dump /sdcard/w.xml");
      lastDump = adbRaw("exec-out", "cat /sdcard/w.xml").toString("utf8");
      must(lastDump.includes("</hierarchy>"), "The dump is not whole");
      return parse(lastDump);
    } catch (error) {
      if (i === 4) throw error;
      await sleep(700);
    }
  }
}

const words = (node) => [node.desc, node.text, ...node.children.map(words)].filter(Boolean).join(" ");
const byId = (nodes, id) => nodes.find((n) => n.id === id);
/**
 * What can be read inside a box. React Native may put the words of a `View` beside it in the tree
 * instead of under it, so the place on the screen decides.
 */
const wordsInside = (nodes, box) => nodes
  .filter((n) => n.left >= box.left && n.right <= box.right && n.top >= box.top && n.bottom <= box.bottom)
  .flatMap((n) => [n.desc, n.text]).filter(Boolean).join(" ");

/** Waits until `test(nodes)` gives something, and returns that. */
async function until(what, test, ms = 15_000) {
  const end = Date.now() + ms;
  for (;;) {
    const found = test(await dump());
    if (found) return found;
    must(Date.now() < end, `Did not happen: ${what}`);
    await sleep(300);
  }
}
const see = (id) => until(`"${id}" on the screen`, (nodes) => byId(nodes, id));
const says = (id, text) => until(`"${id}" says "${text}"`, (nodes) => {
  const n = byId(nodes, id);
  return n && wordsInside(nodes, n).includes(text) && n;
});
const gone = (id) => until(`"${id}" gone`, (nodes) => !byId(nodes, id));

// ---- A finger --------------------------------------------------------------

const at = (x, y) => sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
const press = (n) => at((n.left + n.right) / 2, (n.top + n.bottom) / 2);
const swipe = (x, y1, y2, ms) => sh(`input swipe ${Math.round(x)} ${Math.round(y1)} ${Math.round(x)} ${Math.round(y2)} ${ms}`);
const back = () => sh("input keyevent KEYCODE_BACK");

const [screenW, screenH] = sh("wm size").match(/(\d+)x(\d+)\s*$/m).slice(1).map(Number);
const dp = Number(sh("wm density").match(/(\d+)\s*$/m)[1]) / 160;

/** Top of the keyboard in pixels, or null while it is away. */
function keyboardTop() {
  const line = sh("dumpsys window").split("\n").find((l) => /InsetsSource.*type=ime\b.*visible=true/.test(l));
  const frame = line?.match(/frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/)?.slice(1).map(Number);
  return frame && frame[3] > frame[1] ? frame[1] : null;
}
async function keyboard(up) {
  for (let i = 0; i < 30; i++) {
    const top = keyboardTop();
    if ((top !== null) === up) {
      await sleep(600); // It slides.
      return keyboardTop();
    }
    await sleep(300);
  }
  throw new Error(up ? "The keyboard did not come up" : "The keyboard did not go away");
}

// ---- Pixels ----------------------------------------------------------------

function pixels() {
  const raw = adbRaw("exec-out", "screencap");
  const width = raw.readUInt32LE(0);
  const height = raw.readUInt32LE(4);
  const data = raw.subarray(raw.length - width * height * 4);
  return { width, height, at: (x, y) => [...data.subarray((Math.round(y) * width + Math.round(x)) * 4).subarray(0, 3)] };
}
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Contrast between the fill of a box (its commonest colour) and the colour furthest from it. */
function contrast(image, n) {
  const count = new Map();
  for (let y = n.top + 4; y < n.bottom - 4; y++) for (let x = n.left + 4; x < n.right - 4; x++) {
    const key = image.at(x, y).join();
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const colours = [...count].sort((a, b) => b[1] - a[1]).map(([key]) => luminance(key.split(",").map(Number)));
  return Math.max(...colours.map((l) => (Math.max(l, colours[0]) + 0.05) / (Math.min(l, colours[0]) + 0.05)));
}

function shot(name) {
  writeFileSync(join(out, `${name}.png`), adbRaw("exec-out", "screencap", "-p"));
}

// ---- The backend -----------------------------------------------------------

let backend = null;
/** The example backend with https, on this machine. The emulator sees it as 10.0.2.2. */
async function backendUp() {
  const here = fileURLToPath(new URL("https-backend.mjs", import.meta.url));
  backend = spawn(process.execPath, [here, certificates], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((done, fail) => {
    backend.stdout.once("data", done);
    backend.once("exit", (code) => fail(new Error(`The backend ended with ${code}`)));
  });
}
async function backendDown() {
  const gone = new Promise((done) => backend.once("exit", done));
  backend.kill();
  await gone;
}

// ---- The app ---------------------------------------------------------------

const pid = () => {
  try {
    return sh(`pidof ${APP}`).trim();
  } catch {
    return "";
  }
};
async function start(tab) {
  sh(`am force-stop ${APP}`);
  sh(`am start -W -n ${APP}/.MainActivity`);
  await until("the first screen", (nodes) => byId(nodes, "home"), 60_000);
  if (tab) await go(tab);
}
async function go(tab) {
  press(await see(`tab-${tab}`));
  await until(`tab ${tab}`, (nodes) => byId(nodes, `${tab}-heading`) || byId(nodes, tab));
  await sleep(400);
}
const rows = (nodes) => nodes.filter((n) => n.id.startsWith("repairs-list-item-"));
async function sheetOpen(id) {
  await see(id);
  await sleep(600); // It slides, and the tree has its place before the end of that.
}
async function typeInto(id, text) {
  press(await see(id));
  await keyboard(true);
  sh(`input text ${text.replaceAll(" ", "%s")}`);
  await says(id, text);
}
/** Swipes the form until `id` is wholly on the screen. */
async function reach(id) {
  for (let i = 0; i < 8; i++) {
    const nodes = await dump();
    const n = byId(nodes, id);
    const page = byId(nodes, "report-page");
    if (n && n.top > page.top && n.bottom < page.bottom) return n;
    swipe(screenW - 6 * dp, page.top + page.height * 0.75, page.top + page.height * 0.4, 400);
    await sleep(700);
  }
  throw new Error(`"${id}" cannot be reached`);
}
async function hideKeyboard() {
  if (keyboardTop() === null) return;
  back();
  await keyboard(false);
}

const TOUCH = 44;
function bigEnough(nodes, ids) {
  for (const id of ids) {
    const n = byId(nodes, id);
    must(n, `No "${id}"`);
    must(n.width / dp >= TOUCH - 0.5 && n.height / dp >= TOUCH - 0.5, `"${id}" is ${(n.width / dp).toFixed(1)} x ${(n.height / dp).toFixed(1)} dp`);
  }
}

const results = [];
async function check(name, body) {
  const file = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  try {
    const note = await body();
    must(pid(), "The app is not running any more");
    results.push(true);
    console.log(`ok      ${name}${note ? ` (${note})` : ""}`);
  } catch (error) {
    results.push(false);
    console.log(`FAILED  ${name}: ${error.message}`);
    try {
      shot(`failed-${file}`);
      writeFileSync(join(out, `failed-${file}.xml`), lastDump);
    } catch { /* The first error is the one to read. */ }
  }
}

// ---- The checks ------------------------------------------------------------

sh("settings put secure show_ime_with_hard_keyboard 1");
// A slow emulator puts "System UI isn't responding" over the app, and then nothing below can be read.
// If it is the app itself that stops or hangs, the last check finds that in the log.
sh("settings put global hide_error_dialogs 1");
sh("cmd uimode night no");
sh("settings put system font_scale 1.0");
adb("logcat", "-c");
console.log(`Android ${sh("getprop ro.build.version.release").trim()}, API ${sh("getprop ro.build.version.sdk").trim()}, ${screenW} x ${screenH} px, ${dp} px per dp`);

adb("install", "-r", httpApk);
await check("A release build with an http address refuses it, and says so", async () => {
  await start("repairs");
  await says("error-text", "not secure (https)");
  shot("refuses-http");
});

adb("install", "-r", apk);
await backendUp();
const TABS = ["home", "repairs", "report", "settings"];

await check("Every tab opens", async () => {
  await start();
  await says("home-heading-note", "repairs are open");
  shot("home-light");
  for (const tab of TABS) {
    await go(tab);
    must(byId(await dump(), `tab-${tab}`).selected, `The tab ${tab} is not announced as selected`);
    shot(`${tab}-light`);
  }
  bigEnough(await dump(), TABS.map((tab) => `tab-${tab}`));
});

await check("Home opens a repair, and back goes to the list", async () => {
  await start();
  press(await until("a row", (nodes) => nodes.find((n) => n.id.startsWith("home-list-item-"))));
  await see("repair-heading");
  await sleep(500);
  shot("repair-light");
  back();
  await see("repairs-list");
});

await check("List: filter in a Sheet, scroll, pull to refresh", async () => {
  await start("repairs");
  await until("rows", (nodes) => rows(nodes).length > 2);
  press(await see("filter"));
  await sheetOpen("filter-sheet");
  shot("filter-sheet");
  bigEnough(await dump(), ["filter-status-all", "filter-status-done", "filter-urgent", "filter-clear", "filter-show"]);
  press(await see("filter-status-done"));
  await says("filter-show", "Show 2 repairs");
  press(await see("filter-show"));
  await gone("filter-sheet");
  await until("only the 2 that are done", (nodes) => rows(nodes).length === 2 && rows(nodes).every((n) => /Done/.test(words(n))));
  shot("list-filtered");
  press(await see("filter"));
  await sheetOpen("filter-sheet");
  press(await see("filter-clear"));
  await sleep(300);
  back();
  await gone("filter-sheet");
  await says("repairs-heading-note", "7 repairs");
  swipe(screenW / 2, screenH * 0.35, screenH * 0.8, 700);
  await sleep(1500);
  await says("repairs-heading-note", "7 repairs");
});

await check("Form: missing fields, the server's error at its field, then sent", async () => {
  await start("report");
  press(await reach("report-send"));
  await see("report-title-error");
  const top = await keyboard(true);
  const field = await see("report-title");
  must(field.bottom <= top, `The field with the error is under the keyboard: ${field.bottom} against ${top}`);
  shot("form-missing");
  await hideKeyboard();

  await typeInto("report-title", "Lamp is broken");
  await hideKeyboard();
  await typeInto("report-room", "999");
  await hideKeyboard();
  press(await reach("report-details"));
  await keyboard(true);
  sh("input text It%sstays%sdark");
  const above = keyboardTop();
  await until("the description above the keyboard", (nodes) => {
    const n = byId(nodes, "report-details");
    return n && /stays dark/.test(words(n)) && n.top < above - 44 * dp;
  });
  shot("form-keyboard");
  await hideKeyboard();
  await reach("report-email");
  press(await see("report-email"));
  const edge = await keyboard(true);
  await until("the last field above the keyboard", (nodes) => {
    const n = byId(nodes, "report-email");
    return n && n.bottom <= edge && n.height / dp >= TOUCH - 3;
  });
  shot("form-last-field");
  await hideKeyboard();

  press(await reach("report-send"));
  await says("report-room-error", "no room 999");
  await hideKeyboard();
  shot("form-server-error");
  press(await see("report-room"));
  await keyboard(true);
  for (let i = 0; i < 3; i++) sh("input keyevent KEYCODE_DEL");
  sh("input text 103");
  await says("report-room", "103");
  await hideKeyboard();
  press(await reach("report-send"));
  await says("report-sent", "Lamp is broken");
  shot("form-sent");
  press(await see("report-see"));
  await says("repair-heading", "Lamp is broken");
});

await check("A repair: mark it as done, then delete it after a question", async () => {
  await start("repairs");
  press(await until("the new report", (nodes) => rows(nodes).find((n) => /Lamp is broken/.test(words(n)))));
  press(await see("repair-finish"));
  await says("repair-status", "Done");
  press(await see("repair-delete"));
  await sheetOpen("delete-sheet");
  shot("delete-sheet");
  press(await see("delete-no"));
  await gone("delete-sheet");
  press(await see("repair-delete"));
  await sheetOpen("delete-sheet");
  press(await see("delete-yes"));
  await says("repairs-heading-note", "7 repairs");
});

await check("Without a server: old rows stay, a new start shows the error, retry brings the list", async () => {
  await start("repairs");
  await until("rows", (nodes) => rows(nodes).length > 2);
  await backendDown();
  try {
    swipe(screenW / 2, screenH * 0.35, screenH * 0.8, 700);
    await says("repairs-old", "out of date");
    must(rows(await dump()).length > 2, "The rows are gone");
    shot("list-old");
    await start("repairs");
    await see("error-retry");
    shot("list-error");
    await go("report");
    await typeInto("report-title", "Lamp");
    await hideKeyboard();
    await typeInto("report-room", "103");
    await hideKeyboard();
    press(await reach("report-details"));
    await keyboard(true);
    sh("input text Dark");
    await hideKeyboard();
    press(await reach("report-send"));
    await says("report-not-sent", "Not sent");
    await says("report-title", "Lamp");
    shot("form-not-sent");
  } finally {
    await backendUp();
  }
  await go("repairs");
  await until("rows, or the retry button", (nodes) => byId(nodes, "error-retry") || rows(nodes).length > 2);
  const retry = byId(await dump(), "error-retry");
  if (retry) press(retry);
  await until("rows", (nodes) => rows(nodes).length > 2);
});

await check("Dark: chosen in Settings, and following the phone", async () => {
  await start("settings");
  const corner = [6 * dp, screenH * 0.6];
  const light = luminance(pixels().at(...corner));
  press(await see("theme-item-dark"));
  await until("dark selected", (nodes) => byId(nodes, "theme-item-dark")?.selected);
  await sleep(500);
  const dark = luminance(pixels().at(...corner));
  must(light > 0.8 && dark < 0.05, `The page went from ${light.toFixed(2)} to ${dark.toFixed(2)}`);
  press(await see("theme-item-light"));
  await sleep(500);
  must(luminance(pixels().at(...corner)) > 0.8, "Light did not come back");
  sh("cmd uimode night yes");
  try {
    await sleep(1000);
    must(luminance(pixels().at(...corner)) > 0.8, "The choice Light followed the phone");
    press(await see("theme-item-system"));
    await sleep(700);
    must(luminance(pixels().at(...corner)) < 0.05, "Same as the phone is not dark");
    for (const tab of TABS) {
      await go(tab);
      await sleep(500);
      shot(`${tab}-dark`);
    }
    const image = pixels();
    const n = await see("settings-version");
    must(contrast(image, n) >= 4.5, `The words have a contrast of ${contrast(image, n).toFixed(1)}`);
    await go("repairs");
    press(await until("a row", (nodes) => rows(nodes)[0]));
    await see("repair-heading");
    await sleep(500);
    shot("repair-dark");
    press(await see("repair-delete"));
    await sheetOpen("delete-sheet");
    shot("delete-sheet-dark");
  } finally {
    sh("cmd uimode night no");
  }
});

await check("Text at twice the size: nothing runs off the side, everything can be reached", async () => {
  sh("settings put system font_scale 2.0");
  const inside = (nodes) => {
    for (const n of nodes.filter((m) => m.text)) must(n.left >= 0 && n.right <= screenW, `"${n.text}" runs off the side`);
  };
  try {
    await start();
    for (const tab of TABS) {
      await go(tab);
      inside(await dump());
      shot(`${tab}-large-text`);
    }
    await go("report");
    await reach("report-send");
    shot("report-large-text-end");
    await go("repairs");
    press(await see("filter"));
    await sheetOpen("filter-sheet");
    const nodes = await dump();
    inside(nodes);
    must(byId(nodes, "filter-show")?.bottom <= screenH, "The Sheet's button is not on the screen");
    shot("filter-sheet-large-text");
  } finally {
    sh("settings put system font_scale 1.0");
  }
});

await check("No crash and no JavaScript error in the log", async () => {
  const log = adb("logcat", "-d", "-v", "threadtime");
  writeFileSync(join(out, "logcat.txt"), log);
  must(log.includes(APP), "The log does not mention the app, so it proves nothing");
  const bad = log.split("\n").filter((l) => /FATAL EXCEPTION|ReactNativeJS.*(Error|Invariant)|\sE\sReactNativeJS/.test(l)
    || (l.includes(APP) && /Fatal signal|>>> .* <<<|ANR in|has died: fg/.test(l)));
  must(bad.length === 0, bad.slice(0, 5).join(" | "));
});

await backendDown();
const failed = results.filter((ok) => !ok).length;
console.log(`${results.length} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
