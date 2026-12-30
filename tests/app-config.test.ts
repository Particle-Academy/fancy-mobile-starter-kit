import appJson from "../app.json";

const { expo } = appJson;

test("the names in app.json are ones that Apple and Google accept", () => {
  // Each part starts with a letter. An app created as "2do" gets a part that does not: change it here and in app.json.
  expect(expo.android.package).toMatch(/^[a-z][a-z0-9_]*([.][a-z][a-z0-9_]*)+$/i);
  expect(expo.ios.bundleIdentifier).toMatch(/^[a-z][a-z0-9-]*([.][a-z][a-z0-9-]*)+$/i);
  expect(expo.scheme).toMatch(/^[a-z][a-z0-9+.-]*$/);
});

test("no secret is in app.json: everybody who has the app can read it", () => {
  const names: string[] = [];
  JSON.stringify(expo.extra, (name, value) => (names.push(name), value));
  expect(names.filter((name) => /key|secret|token|password/i.test(name))).toEqual([]);
});

test("the release address is https, or still empty", () => {
  expect(expo.extra.apiUrl.release).toMatch(/^(https:[/][/].+)?$/);
});
