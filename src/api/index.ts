import Constants from "expo-constants";
import { createClient } from "./client";

// The addresses are in app.json, under "extra". They are not secret: everything in an app
// can be read by whoever has it on their phone. So never put a key or a password there.
const apiUrl = Constants.expoConfig?.extra?.apiUrl as { development?: string; release?: string } | undefined;

export const api = createClient({
  address: { ...apiUrl, dev: __DEV__, devComputer: Constants.expoConfig?.hostUri },
});
