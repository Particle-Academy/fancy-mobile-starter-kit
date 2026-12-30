// Loaded into create-expo-app by create.mjs: answers its three questions to GitHub from a local
// archive of this repo, made as GitHub makes one. Everything else is create-expo-app's own.
import { readFileSync } from "node:fs";

const { FAKE_GITHUB_REPO: repo, FAKE_GITHUB_ARCHIVE: archive } = process.env;
const answers = {
  [`https://api.github.com/repos/${repo}`]: () => Response.json({ default_branch: "main" }),
  [`https://api.github.com/repos/${repo}/contents/package.json?ref=main`]: () => Response.json({}),
  [`https://codeload.github.com/${repo}/tar.gz/main`]: () => new Response(readFileSync(archive)),
};
const real = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const answer = answers[String(url)];
  if (answer) console.log(`(local) ${url}`);
  return answer ? answer() : real(url, init);
};
