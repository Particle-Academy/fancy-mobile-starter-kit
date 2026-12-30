import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { labels } from "@/labels";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join("src", f));

/** Words between tags, and words given to a prop that people read or hear. */
function wordsIn(source: string): string[] {
  const code = source.replace(/[/][*][^]*?[*][/]|^\s*[/][/].*$/gm, "");
  const text = [...code.matchAll(/(?:[a-z"'}/])>\s*([A-Z][A-Za-z ,.!?']+)\s*<[/A-Z]/g)].map((m) => m[1]!);
  const props = [...code.matchAll(/\b(?:label|title|heading|description|placeholder|accessibilityLabel|accessibilityHint|note)[=:]\s*"([^"]+)"/g)].map((m) => m[1]!);
  return [...text, ...props];
}

test("every word people see is in src/labels.ts", () => {
  expect(files.length).toBeGreaterThan(8);
  expect(files.flatMap((f) => wordsIn(readFileSync(f, "utf8")).map((words) => `${f}: ${words}`))).toEqual([]);
});

test("the check above sees words", () => {
  expect(wordsIn('<Text size="sm">Save it</Text> <Button accessibilityLabel="Close" />')).toEqual(["Save it", "Close"]);
});

test("no label is empty, and every function gives words", () => {
  const visit = (value: unknown, path: string) => {
    if (typeof value === "string") expect([path, value.trim().length > 0]).toEqual([path, true]);
    else if (typeof value === "object") for (const [k, v] of Object.entries(value!)) visit(v, `${path}.${k}`);
  };
  visit(labels, "labels");
  expect([0, 1, 2].map(labels.home.open)).toEqual(["Nothing is waiting for repair", "1 repair is open", "2 repairs are open"]);
  expect(labels.date("2026-05-04")).toBe("4 May");
});
