// npm run bundle
//
// Makes the release JavaScript for Android and iOS in dist/, and checks what is in it. It needs
// no phone and no Xcode, so it finds a wrong import in seconds. It does not prove that the app
// runs: for that, build it.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, win32 } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "dist");
rmSync(out, { recursive: true, force: true });

const expo = createRequire(import.meta.url).resolve("expo/bin/cli");
const args = [expo, "export", "--platform", "android", "--platform", "ios", "--source-maps", "--max-workers", "2", "--output-dir", "dist"];
const run = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
if (run.status !== 0) process.exit(run.status ?? 1);

const files = readdirSync(out, { recursive: true }).map(String);
const uses = readFileSync(join(root, "src/icons.ts"), "utf8").match(/lucide-react-native[/]icons[/]/g)?.length ?? 0;
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "ok    " : "FAILED"} ${name}`);
  if (!ok) failed += 1;
};
for (const platform of ["android", "ios"]) {
  const map = files.find((f) => f.includes(platform) && f.endsWith(".map"));
  const code = files.find((f) => f.includes(platform) && /[.](hbc|js)$/.test(f));
  if (!map || !code) {
    check(`${platform}: a bundle and its source map`, false);
    continue;
  }
  const sources = JSON.parse(readFileSync(join(out, map), "utf8")).sources.map((s) => s.split(win32.sep).join("/"));
  const icons = sources.filter((s) => /lucide-react-native[/]dist[/].*[/]icons[/]/.test(s)).length;
  console.log(`${platform}: ${Math.round(statSync(join(out, code)).size / 1024)} kB, ${sources.length} files, ${icons} icons`);
  check(`${platform}: one copy of React`, sources.filter((s) => s.endsWith("node_modules/react/index.js")).length === 1);
  // An icon with an old name brings a second file with the new one.
  check(`${platform}: only the ${uses} icons in src/icons.ts`, icons >= uses && icons <= uses * 2);
  check(`${platform}: no example backend and no tests`, !sources.some((s) => /example-backend[/]|[/]tests[/]/.test(s)));
}
process.exit(failed ? 1 : 0);
