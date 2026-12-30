# Working on this app

This app was made from the Fancy mobile starter kit: Expo 58, React Native, expo-router and
[@particle-academy/react-native-fancy](https://github.com/Particle-Academy/react-native-fancy).
This file is the full guide. `CLAUDE.md` only points here.

The example, reporting repairs in a building, is there to be replaced. After creating an app you
can delete `CONTRIBUTING.md` and `CHANGELOG.md`, which are about the kit, and write your own
`README.md`.

## Commands

| Command | What it does |
|---|---|
| `npm start` | The example backend and Expo together |
| `npm run android`, `npm run ios` | The same, and opens the app on an emulator, simulator or phone |
| `npm run backend` | Only the example backend. `-- --slow`, `-- --empty` and `-- --broken` show those states |
| `npm test` | All tests. One file: `npx jest tests/client` |
| `npm run typecheck` | TypeScript |
| `npm run bundle` | The release JavaScript for Android and iOS, with a check of what is in it |
| `npx expo prebuild` | Makes the native projects in `android/` and `ios/`. They are not committed |

**Before you finish a change:** `npm run typecheck`, `npm test`, `npm run bundle`, and look at the
screen you changed in light and in dark.

## Where things are

```
app.json              name, identifiers, icon, and the address of your backend
src/app/              the screens; a file here is a screen (expo-router)
  _layout.tsx         theme and status bar
  (tabs)/_layout.tsx  the tab bar
  (tabs)/index.tsx    Home
  (tabs)/repairs/     the list, and [id].tsx for one repair
  (tabs)/report.tsx   the form
  (tabs)/settings.tsx
src/api/client.ts     requests, timeout, errors, the https rule
src/api/repairs.ts    the calls this app makes
src/api/useResource.ts  loading, error, refresh and retry for a screen
src/components/       parts that more than one screen uses
src/theme/brand.ts    your colours
src/labels.ts         every word people see
src/icons.ts          every icon
example-backend/      made-up data, for development only
tests/                the tests; tests/server.ts stands in for the network
```

## Build with the kit

- Take components from `@particle-academy/react-native-fancy` first: `Text`, `Button`, `Input`,
  `Textarea`, `Card`, `List`, `Sheet`, `Icon`. Its own `AGENTS.md`, in `node_modules`, lists every
  prop. Do not use React Native's `Text`, `Button` or `TextInput` directly.
- The kit has no switch, no segmented control and no badge yet. `src/components/Choice.tsx` is a
  row of Buttons instead. Do not add a UI library for one component.
- Colours come from `useAppTheme()`, never from a hex value in a screen.
- Give everything a person can press or fill in a `testID`. Tests and agents find it by that.
- The catalog server is `https://ui.particle.academy/mcp` (streamable HTTP, no API key; MCP id
  `fancy-ui`). Use `search-components` to find a component and `check-versions` to see whether the
  app's Fancy packages are current.

## Add a screen

1. Make a file in `src/app/`. `src/app/(tabs)/help.tsx` is a new tab; `src/app/help.tsx` is a
   screen over the tabs.
2. For a tab, add a `<Tabs.Screen>` in `src/app/(tabs)/_layout.tsx`, and its icon in `src/icons.ts`.
3. Put its words in `src/labels.ts`. A test fails on words written in a screen.
4. Wrap a tab in `<Page>`: it keeps clear of the clock and the camera.
5. Write its test in `tests/app.test.tsx`. `open("/help")` starts the whole app on that screen.

A screen that loads something:

```tsx
const { data, error, loading, refreshing, refresh, retry } = useResource(listRepairs);
```

It loads when the screen comes to the front. `error` can be set while `data` still holds what came
before: show both, as `src/app/(tabs)/repairs/index.tsx` does.

## Connect your backend

1. Set the addresses in `app.json`:

   ```json
   "extra": { "apiUrl": { "development": "http://localhost:4000", "release": "https://api.example.com" } }
   ```

   A release build uses `release` only and **takes only https**; with an http address it sends
   nothing and says so. Do not weaken that rule. In development `localhost` becomes the address of
   your computer by itself, so a phone on the same network reaches it.
2. Describe your data and calls as `src/api/repairs.ts` does.
3. Put `expo start`, `expo start --android` and `expo start --ios` in the scripts `start`,
   `android` and `ios` of `package.json`, remove the script `backend`, and delete
   `example-backend/` and `tests/example-backend.test.ts`.

The client reads what most frameworks send:

| Answer | What the app gets |
|---|---|
| 200 to 299 with JSON, or empty | the data |
| 400 or 422 with `{ "errors": { "room": "There is no room 999" } }` (a list of texts works too) | `ApiError` `invalid`, with the texts in `fields` for the form |
| 404 | `notFound` |
| 500 and up | `server` |
| any other status | `refused` |
| no answer in 10 seconds, no connection, no JSON | `timeout`, `offline`, `unreadable` |

After a timeout nobody knows whether the server did what was asked. So the form sends an
`Idempotency-Key` header that stays the same when a person sends the same report again, and is new
when they changed something. Your backend should keep it
and answer a repeat with the first result, as `example-backend/server.mjs` does.

## Never in the app

- **No keys.** No key of an AI provider, a payment service or a mail service, not in the code, not
  in `app.json`, not in an `EXPO_PUBLIC_` variable. Everything in an app can be read by anyone who
  installs it, and with your key they spend your money. Put the key on your backend and let the
  app ask your backend.
- **No sign-in token in AsyncStorage or a file.** When you add sign-in, keep the token in the
  phone's secure storage: `expo-secure-store` uses the Keychain on iOS and the Keystore on Android.
  It is not installed here. Give the token to the client with the `headers` option of
  `createClient` in `src/api/index.ts`.
- **No trust in what the app sends.** The checks in the form are for the person's convenience. The
  backend checks everything again.

## Colours

Change `src/theme/brand.ts`. `npm test` fails when words on your colours are hard to read
(contrast under 4.5 to 1). The icon is `assets/icon.png` (1024 by 1024, no transparency) and
`assets/icon-android.png` (keep the drawing in the middle two thirds).

## Translate

`src/labels.ts` holds one object. Write a second one of the type `Labels` and choose between them
at the end of the file, for example by the phone's language:

```ts
const language = Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2);
export const labels: Labels = language === "nl" ? nl : en;
```

The errors that a server sends are shown as they are: let your backend answer in the right language.

## Good to know

- **The choice of light or dark lasts until the app is closed.** Keeping it needs a storage module,
  which is not installed. `src/theme/AppTheme.tsx` is the place to read and write it.
- **Import each icon by itself**, `lucide-react-native/icons/bell`. An import from
  `lucide-react-native` puts all of its icons in the app.
- **`overrides` in `package.json`** replace old packages with known weaknesses, deep in Expo's and
  Jest's own tools. After an upgrade of Expo, try without each one and run `npm audit`.
  The first three are different: they hold packages with native code at the version this Expo is made
  for. Without them npm takes the newest, and the Android app does not build. After an upgrade of Expo
  `npm test` says which version each one needs.
- **Upgrade Expo** with `npx expo install expo@latest --fix`. It sets the versions that belong
  together; do not raise `react` or `react-native` on their own.
- **The identifiers** `com.example...` in `app.json` must be your own before the first upload to a
  store, and each part must start with a letter.
- **`npx expo prebuild` asks for `expo-system-ui`.** It is not needed for the screens: they follow the
  phone's light or dark setting without it.
- **Without `npm run android`'s backend** the lists say that there is no connection, and a line for
  developers says how to start it. That line is not in a release build.

## What has been tested where

Unit tests, with the real screens and navigation in memory; the JavaScript bundles for Android and
iOS; and the release build, worked by a script on an Android 16 emulator and an iPhone 17 simulator
with iOS 26. Working without a server and refusing an http address were tried on Android only. Nobody
has used it on a real phone, on a tablet, in landscape, or with TalkBack or VoiceOver. Check those
yourself, and do not tell anyone that it works there before you have.
