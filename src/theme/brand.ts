import type { ThemeTokens } from "@particle-academy/react-native-fancy";

/**
 * Your colours. This is the only file with colours in it: change it and the whole app follows.
 *
 * 1. Replace the eleven steps of `brand` with your own colour, from very light to very dark.
 *    `npm test` fails when words on it would be hard to read.
 * 2. Set `page`, the colour behind everything.
 * 3. The icon's background colour is in app.json.
 */
const brand = {
  50: "#eef8f3",
  100: "#d5eee2",
  200: "#aedcc8",
  300: "#7dc3a8",
  400: "#4ba585",
  500: "#2d886a",
  600: "#1f6d55",
  700: "#1b5e4b",
  800: "#184a3c",
  900: "#143c32",
  950: "#09221c",
};

export const page = { light: "#f7f5ef", dark: "#101513" };

/** The filled panel on the Home screen. */
export const panel = {
  light: { fill: brand[700], text: "#ffffff", soft: brand[100] },
  dark: { fill: brand[900], text: "#ffffff", soft: brand[200] },
};

/** The chosen tab, and small marks in the brand colour. */
export const mark = { light: brand[700], dark: brand[300] };

/** The theme tokens of react-native-fancy. What is not set here keeps the kit's own value. */
export const tokens: ThemeTokens = {
  palette: { accent: brand, info: brand },
  light: {
    accent: brand[600],
    focus: brand[500],
    surface: "#ffffff",
    "surface-muted": "#efece3",
    "surface-hover": "#f1eee6",
    border: "#e2ded2",
    text: "#1c211f",
    "text-soft": "#3b423f",
    "text-muted": "#5e6661",
    "text-subtle": "#4c5450",
  },
  dark: {
    accent: brand[600],
    focus: brand[400],
    surface: "#1a201d",
    "surface-muted": "#262e2a",
    "surface-hover": "#202824",
    input: "#1a201d",
    border: "#343d38",
    text: "#eef1ee",
    "text-soft": "#d3d9d5",
    "text-muted": "#a3ada7",
    "text-subtle": "#b1bab4",
  },
};
