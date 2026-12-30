import { existsSync, readFileSync } from "node:fs";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

test("every package with native code has the version this Expo is made for", () => {
  // npm installs the newest one when nobody names a version, and then the app does not build. When this fails after an
  // upgrade of Expo, put the version in brackets in "overrides" in package.json and run `npm install`.
  const list: Record<string, string> = read("node_modules/expo/bundledNativeModules.json");
  const wrong: string[] = [];
  let checked = 0;
  for (const [name, wanted] of Object.entries(list)) {
    const path = `node_modules/${name}/package.json`;
    if (!existsSync(path)) continue;
    checked++;
    const have = read(path).version.split(/[.-]/).map(Number);
    const want = wanted.replace(/^[~^]/, "").split(/[.-]/).map(Number);
    const patch = /^[~^]/.test(wanted) ? have[2]! >= want[2]! : have[2] === want[2];
    if (have[0] !== want[0] || have[1] !== want[1] || !patch) wrong.push(`${name} ${have.join(".")} (${wanted})`);
  }
  expect(checked).toBeGreaterThan(10);
  expect(wrong).toEqual([]);
});
