// Breaks one thing at a time; the named test file must notice every one. Each file is restored
// in a `finally`. Exits 1 if a break survives, 2 if a pattern is no longer in the file.
//
//   node .github/checks/sabotage.mjs            all of them
//   node .github/checks/sabotage.mjs Form       only the names that contain "Form"
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const jest = `${root}/node_modules/jest/bin/jest.js`;
const TABS = "src/app/(tabs)/";
const LIST = `${TABS}repairs/index.tsx`;
const ONE = `${TABS}repairs/[id].tsx`;
const FORM = `${TABS}report.tsx`;

const BREAKS = [
  ["Client: a release build takes http", "src/api/client.ts", 'if (!dev) throw new ApiError("insecure");', "", "client"],
  ["Client: https is checked in small letters only", "src/api/client.ts", "if (!/^https:/i.test(url)) {", "if (/^http:/.test(url)) {", "client"],
  ["Client: always a development build", "src/api/index.ts", "dev: __DEV__", "dev: true", "client"],
  ["Client: a release falls back on the development address", "src/api/client.ts", "(dev ? development : release)", "(dev ? development : release || development)", "client"],
  ["Client: localhost stays localhost on a phone", "src/api/client.ts", "if (computer)", "if (false)", "client"],
  ["Client: no timeout", "src/api/client.ts", "      abort.abort();\n", "", "client"],
  ["Client: a timeout reads as no connection", "src/api/client.ts", 'late ? "timeout" : "offline"', '"offline"', "client"],
  ["Client: a server error reads as data", "src/api/client.ts", 'if (status >= 500) throw new ApiError("server", status);', "", "client"],
  ["Client: only single texts per field", "src/api/client.ts", "Array.isArray(words) ? words[0] : words", "words", "client"],
  ["Client: the headers are left out", "src/api/client.ts", "          ...own,\n", "", "client"],
  ["Example backend: a repeat makes a second report", "example-backend/server.mjs", "if (key && sent.has(key)) return [201, sent.get(key)];", "", "example-backend"],
  ["Example backend: any room will do", "example-backend/server.mjs", "if (!ROOMS.includes(text(\"room\")))", "if (!text(\"room\"))", "example-backend"],
  ["List: the error looks like an empty list", LIST, "error && !data ? <ErrorView error={error} onRetry={retry} /> : on > 0", "on > 0", "app.test"],
  ["List: retry does nothing", "src/api/useResource.ts", 'retry: () => run("first")', "retry: () => {}", "app.test"],
  ["List: a failed refresh is not mentioned", LIST, "error && data ? (", "false ? (", "app.test"],
  ["List: a failed refresh throws the rows away", "src/api/useResource.ts", "        setError(reason instanceof", "        setData(undefined);\n        setError(reason instanceof", "app.test"],
  ["List: never says loading", LIST, "loading={loading}", "loading={false}", "app.test"],
  ["List: not loaded again when it comes back", "src/api/useResource.ts", 'run(seen.current ? "quiet" : "first");', 'if (!seen.current) run("first");', "app.test"],
  ["Filter: the status is ignored", LIST, '(status === "all" || repair.status === status) &&', "", "app.test"],
  ["Filter: Clear does nothing", LIST, "onPress={() => setFilter(NO_FILTER)}", "onPress={() => {}}", "app.test"],
  ["Repair: deleted without a question", ONE, "onPress={() => setAsking(true)}", 'onPress={() => void act("delete")}', "app.test"],
  ["Repair: a failed delete is silent", ONE, 'setFailed(reason instanceof ApiError ? reason : new ApiError("unreadable"));', "", "app.test"],
  ["Home: the wrong visit comes first", `${TABS}index.tsx`, "a.visitOn!.localeCompare(b.visitOn!)", "b.visitOn!.localeCompare(a.visitOn!)", "app.test"],
  ["Home: back does not go to the list", `${TABS}index.tsx`, ", { withAnchor: true }", "", "app.test"],
  ["Form: sent with fields missing", FORM, "if (Object.keys(wrong).length > 0) return", "if (false) return", "app.test"],
  ["Form: the server's words are not at their field", "src/reportForm.ts", "if (field) errors[field] = words;", "if (!field) errors.title = words;", "app.test"],
  ["Form: does not say that it was not sent", FORM, "    setNotSent(reason);\n", "", "app.test"],
  ["Form: emptied when it was not sent", FORM, "    setErrors(wrong);\n", "    setErrors(wrong);\n    setReport(EMPTY);\n", "app.test"],
  ["Form: a second try counts as a new report", FORM, "sendRepair(repair, last.current.key)", "sendRepair(repair, newKey())", "app.test"],
  ["Form: a changed report keeps the old mark", FORM, "if (content !== last.current.content)", "if (!last.current.key)", "app.test"],
  ["Form: can be sent twice", FORM, "loading={sending} onPress", "onPress", "app.test"],
  ["Form: the cursor does not go to the first error", FORM, "if (first) inputs.current[first]?.focus();", "if (first) {}", "app.test"],
  ["Theme: the choice does nothing", "src/theme/AppTheme.tsx", "<ThemeProvider mode={mode}", '<ThemeProvider mode="system"', "app.test"],
  ["Theme: grey words that are hard to read", "src/theme/brand.ts", '"text-muted": "#5e6661"', '"text-muted": "#8e9691"', "theme"],
  ["Theme: a brand colour too light for white words", "src/theme/brand.ts", '600: "#1f6d55"', '600: "#4fae8f"', "theme"],
  ["Labels: words in a screen", `${TABS}settings.tsx`, "{say.exampleData}</Text>", "Example data</Text>", "labels"],
  ["app.json: a key", "app.json", '"extra": {', '"extra": {\n      "paymentKey": "x",', "app-config"],
  ["app.json: a release address with http", "app.json", '"release": ""', '"release": "http://api.example.com"', "app-config"],
];

const [only] = process.argv.slice(2);
const chosen = BREAKS.filter(([name]) => !only || name.includes(only));
const jestSays = (tests) => spawnSync(process.execPath, [jest, `tests/${tests}`], { cwd: root, encoding: "utf8", env: { ...process.env, CI: "1" } });

let survived = 0;
let stale = 0;
for (const [name, file, from, to, tests] of chosen) {
  const path = `${root}/${file}`;
  const good = readFileSync(path, "utf8");
  if (good.split(from).length !== 2) {
    console.log(`STALE     ${name}: the text is ${good.split(from).length - 1} times in ${file}`);
    stale += 1;
    continue;
  }
  try {
    writeFileSync(path, good.replace(from, () => to));
    const { status, stderr } = jestSays(tests);
    // A test that failed, not a file that could not be read.
    const noticed = status !== 0 && /Tests: +\d+ failed/.test(stderr);
    console.log(`${noticed ? "noticed  " : "SURVIVED "} ${name}`);
    if (!noticed) survived += 1;
  } finally {
    writeFileSync(path, good);
  }
}
console.log(`${chosen.length} breaks, ${survived} survived, ${stale} stale`);
process.exit(survived ? 1 : stale ? 2 : 0);
