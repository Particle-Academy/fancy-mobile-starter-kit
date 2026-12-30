// Gets a checkout ready for a device test build. Changes files, so only on a runner:
//
//   node .github/device/prepare.mjs address <url>          the release address in app.json
//   node .github/device/prepare.mjs android-trust <ca.pem> lets the generated Android project trust the test CA
//
// The app's own code stays as it is: the release build under test is the real one, https rule included.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [what, value] = process.argv.slice(2);
if (what === "address" && value) {
  const config = JSON.parse(readFileSync("app.json", "utf8"));
  config.expo.extra.apiUrl.release = value;
  writeFileSync("app.json", JSON.stringify(config, null, 2));
} else if (what === "android-trust" && value) {
  const main = "android/app/src/main";
  mkdirSync(`${main}/res/raw`, { recursive: true });
  mkdirSync(`${main}/res/xml`, { recursive: true });
  copyFileSync(value, `${main}/res/raw/test_ca.pem`);
  writeFileSync(`${main}/res/xml/network_security_config.xml`, `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors><certificates src="system" /><certificates src="@raw/test_ca" /></trust-anchors>
  </base-config>
</network-security-config>
`);
  const file = `${main}/AndroidManifest.xml`;
  const manifest = readFileSync(file, "utf8");
  const changed = manifest.replace("<application ", '<application android:networkSecurityConfig="@xml/network_security_config" ');
  if (changed === manifest) throw new Error("No <application in the manifest");
  writeFileSync(file, changed);
} else {
  console.error("Usage: see the top of this file");
  process.exit(2);
}
