// Proves the command in the README, with the last commit in place of what is on GitHub:
//
//   node .github/checks/create.mjs <empty folder> [name of the app]
//
// Runs the real create-expo-app, which also installs the packages, then looks at the new names
// and runs the new app's own type check and tests.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [folder, name = "Corner-Shop"] = process.argv.slice(2);
if (!folder) {
  console.error("Usage: node .github/checks/create.mjs <empty folder> [name]");
  process.exit(2);
}
const REPO = "Particle-Academy/fancy-mobile-starter-kit";
const root = fileURLToPath(new URL("../..", import.meta.url));
const at = resolve(folder);
mkdirSync(at, { recursive: true });
const archive = join(at, "archive.tar.gz");
execFileSync("git", ["archive", "--format=tar.gz", "--prefix=fancy-mobile-starter-kit-main/", "-o", archive, "HEAD"], { cwd: root });

function run(command, cwd, env = {}) {
  console.log(`> ${command}`);
  const { status } = spawnSync(command, { cwd, shell: true, stdio: "inherit", env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1", ...env } });
  if (status !== 0) process.exit(status ?? 1);
}
run(`npx --yes create-expo-app@latest ${name} --template https://github.com/${REPO}`, at, {
  NODE_OPTIONS: `--import=${pathToFileURL(join(root, ".github/checks/fake-github.mjs"))}`,
  FAKE_GITHUB_REPO: REPO,
  FAKE_GITHUB_ARCHIVE: archive,
});

const app = join(at, name);
const read = (file) => readFileSync(join(app, file), "utf8");
const { expo } = JSON.parse(read("app.json"));
const manifest = JSON.parse(read("package.json"));
const word = name.replace(/[^a-z0-9]/gi, "").toLowerCase();
const files = readdirSync(app);
const kept = readdirSync(root).filter((f) => !f.startsWith(".") && !["node_modules", "dist", "gitignore", "ios", "android", "expo-env.d.ts"].includes(f));
const texts = readdirSync(app, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !/node_modules|[.]git($|[^i])/.test(f.parentPath) && /[.](tsx?|mjs|js|json|md)$/.test(f.name))
  .map((f) => join(f.parentPath, f.name));

const checks = [
  ["name and slug", expo.name === name && expo.slug === name],
  ["scheme", expo.scheme === word],
  ["bundle identifier and package", expo.ios.bundleIdentifier === `com.example.${word}` && expo.android.package === `com.example.${word}`],
  ["package.json: name, version 1.0.0, no link to our repo", manifest.name === name.toLowerCase() && manifest.version === "1.0.0" && !manifest.repository],
  // CONTRIBUTING.md is about the kit, and explains those words.
  ["no HelloWorld left", texts.length > 30 && !texts.some((f) => !f.endsWith("CONTRIBUTING.md") && /helloworld/i.test(readFileSync(f, "utf8")))],
  ["every other file came along", kept.every((f) => files.includes(f))],
  ["nothing of .github", !existsSync(join(app, ".github"))],
  // create-expo-app stops at a link on Windows without Developer Mode, and elsewhere turns it into the full path on that computer.
  ["no links in this repo", !/^120000/m.test(execFileSync("git", ["ls-tree", "-r", "HEAD"], { cwd: root, encoding: "utf8" }))],
  [".gitignore is ours", files.includes(".gitignore") && !files.includes("gitignore") && read(".gitignore").includes("/android/")],
  ["the packages are installed", existsSync(join(app, "node_modules/expo/package.json"))],
];
let failed = 0;
for (const [what, ok] of checks) {
  console.log(`${ok ? "ok    " : "FAILED"} ${what}`);
  if (!ok) failed += 1;
}
if (failed) process.exit(1);
run("npm run typecheck", app);
run("npm test", app);
