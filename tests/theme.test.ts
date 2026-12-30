import appJson from "../app.json";
import { mark, page, panel, tokens } from "@/theme/brand";

const luminance = (hex: string) => {
  expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};
const brand = tokens.palette!.accent!;

// 4.5 to 1 is what words need to be readable (WCAG AA).
describe.each(["light", "dark"] as const)("in %s", (mode) => {
  const t = tokens[mode]!;
  const pairs: Array<[string, string | undefined, string | undefined]> = [
    ...(["text", "text-soft", "text-muted", "text-subtle"] as const).flatMap((role) => [
      [`${role} on the page`, t[role], page[mode]] as [string, string | undefined, string],
      [`${role} on a card`, t[role], t.surface] as [string, string | undefined, string | undefined],
    ]),
    ["text-subtle on a muted card", t["text-subtle"], t["surface-muted"]],
    ["the panel's words", panel[mode].text, panel[mode].fill],
    ["the panel's small words", panel[mode].soft, panel[mode].fill],
    ["the brand mark on the page", mark[mode], page[mode]],
    ["the chosen tab", mark[mode], t.surface],
    ["white on a button", "#ffffff", mode === "light" ? brand[600] : brand[700]],
    ["white on a chosen button", "#ffffff", t.accent],
  ];
  test.each(pairs)("%s can be read", (_, words, behind) => {
    expect(contrast(words!, behind!)).toBeGreaterThanOrEqual(4.5);
  });
});

test("the icon has the brand colour", () => {
  expect(appJson.expo.android.adaptiveIcon.backgroundColor).toBe(brand[700]);
});
