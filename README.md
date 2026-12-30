# Fancy mobile starter kit

A starter app for iOS and Android, made with [Expo](https://expo.dev) and the
[Fancy Dev Kit](https://ui.particle.academy) components for React Native. It works with any
backend. One command gives you an app that runs, looks finished, and is yours to change.

The example in it is a small app for reporting repairs in a building. All its data is made up.

<!-- fancy-agents-note:start -->
> **For agents.** The Fancy Dev Kit is listed on the Fancy MCP catalog server at
> `https://ui.particle.academy/mcp` (streamable HTTP, no API key; MCP id `fancy-ui`),
> with install commands and docs. How an agent works on an app made from this kit is in
> [AGENTS.md](./AGENTS.md).
<!-- fancy-agents-note:end -->

## Create an app

```bash
npx create-expo-app@latest my-app --template https://github.com/Particle-Academy/fancy-mobile-starter-kit
cd my-app
npm run android
```

`npm run ios` does the same on a Mac. You need Node 22.13 or newer and what
[Expo asks for](https://docs.expo.dev/get-started/set-up-your-environment/): an emulator, a
simulator, or the Expo Go app on your phone.

The command names the app after its folder: its name, its scheme and its identifiers
(`com.example.myapp`) in `app.json`. Change `com.example` to your own before you put it in a
store; it cannot be changed after that. Start the folder's name with a letter.

## What is in it

- **Four tabs** with expo-router: Home, a list with a detail screen, a form, and Settings.
- **Light, dark, or the same as the phone**, and one file for your colours: `src/theme/brand.ts`.
- **A list** with pull to refresh, a filter, and its loading, empty and error states.
- **A form** that checks what is filled in, shows the server's errors at their fields, stays
  clear of the keyboard, and says so when something was not sent.
- **A small API client** with a timeout and readable errors. A release build talks https only.
- **An example backend**, one Node file without packages, for development only. `npm run android`
  starts it for you.
- **All words in one file**, `src/labels.ts`, ready for a translation.
- **Tests** for all of this: `npm test`.

Not in it: sign-in, notifications, chat, and publishing to the stores. The choice of light or
dark lasts until the app is closed.

## What has run where

The release build of the app is worked by a script on an Android 16 emulator and an iPhone 17
simulator with iOS 26: every tab, the list with its filter, the form with its errors, deleting after a
question, dark mode and very large text. Without a server, and with an address that is not https, it was
tried on Android only. It has **not** been tried on a real phone or a tablet, in landscape, or with
TalkBack or VoiceOver.

## Next

[AGENTS.md](./AGENTS.md) is the full guide, for people as much as for agents: the commands, how
to connect your backend, how to add a screen, and what never belongs in an app.

MIT licence. Notes for maintainers of this kit are in [CONTRIBUTING.md](./CONTRIBUTING.md).
