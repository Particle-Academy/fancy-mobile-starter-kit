// The example backend with https, because a release build of the app takes nothing else:
//
//   node .github/device/https-backend.mjs <folder with server.key and server.pem>
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { join } from "node:path";
import { exampleBackend } from "../../example-backend/server.mjs";

const [folder] = process.argv.slice(2);
const read = (name) => readFileSync(join(folder, name));
createServer({ key: read("server.key"), cert: read("server.pem") }, exampleBackend()).listen(4443, () => console.log("https on 4443"));
