const expoPreset = require("jest-expo/jest-preset");

// react-native-svg's CSS selector packages are ES modules in the versions pinned in
// package.json ("overrides"), so Babel must read them too.
const esModules = "css-select|css-what|domutils|domhandler|dom-serializer|domelementtype|entities|boolbase|nth-check";

module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/tests/**/*.test.ts", "<rootDir>/tests/**/*.test.tsx"],
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.replace("/node_modules/", `/node_modules/(?!(?:${esModules})/)`),
  ),
  moduleNameMapper: {
    // Metro reads Lucide's ES modules; Jest cannot, so tests take the CommonJS copy of the same icon.
    "^lucide-react-native/icons/(.*)$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  maxWorkers: 2,
  // The first test of a file also waits for Babel to read React Native.
  testTimeout: 30000,
};
