// Starts the example backend and Expo together: npm start, npm run android, npm run ios.
// Once the app talks to your own backend, put "expo start" in those scripts in package.json
// and delete this folder.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { listen } from "./server.mjs";

try {
  await listen();
} catch (error) {
  if (error.code !== "EADDRINUSE") throw error;
  console.log("Port 4000 is taken: using what is running there as the backend.");
}

const expo = createRequire(import.meta.url).resolve("expo/bin/cli");
const child = spawn(process.execPath, [expo, "start", ...process.argv.slice(2)], { stdio: "inherit" });
// Ctrl+C goes to Expo, which ends by itself; this ends with it.
process.on("SIGINT", () => {});
child.on("exit", (code) => process.exit(code ?? 0));
