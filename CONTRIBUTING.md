# Contributing to the Fancy mobile starter kit

> **You made an app from this kit?** This file is not about your app. You can delete it, and
> `CHANGELOG.md` too. The guide to your app is [AGENTS.md](./AGENTS.md).

## This repo is copied into every new app

`create-expo-app` copies the files of the default branch, so whatever is on `main` is in the next
app. What it does with them:

- **It leaves out every file and folder that starts with a dot.** So what is only for us goes in
  `.github/`: workflows, device tests, checks, screenshots.
- **`gitignore`, without the dot, becomes the new app's `.gitignore`.** Keep the two the same.
- **It replaces `HelloWorld` and `helloworld` in `app.json`** by the name of the new app, and sets the
  name in `package.json`. Write those words nowhere else.
- **It follows no links.** On Windows without Developer Mode a symbolic link stops it with an error;
  elsewhere the link comes out as a full path on that person's computer. So `CLAUDE.md` here is a
  file with one line that includes `AGENTS.md`, not a link as in our other repos. Never make it a
  copy.
- **It runs `npm install` with our lock file.** Always commit the lock file.

`node .github/checks/create.mjs <empty folder>` does all this with your last commit and the real
`create-expo-app`, and runs the new app's tests. CI does it on Linux and Windows.

## Checks

```bash
npm ci
npm run typecheck
npm test
npm run bundle
npm audit
node .github/checks/sabotage.mjs                    # breaks things on purpose; every break must be noticed
node .github/checks/create.mjs <empty folder>
```

`.github/workflows/device.yml` builds the release app and works it on an Android emulator and an
iPhone simulator. The `ios` job must not be a required check: a Mac runner is often not available in
time. Release builds refuse http, so the tests run the example backend with https and a certificate
made for that run (`.github/device/`). The code of the app is not changed for them, only the address.

After a green run, update "What has run where" in `README.md` and `AGENTS.md`, and the screenshots.

## Dependencies

Only what Expo's own template for expo-router needs, and the kit. `expo-constants`,
`expo-linking`, `react-native-safe-area-context` and `react-native-screens` are here because
expo-router requires them. Every other package needs approval first.

Update `CHANGELOG.md` in the same commit as the change.
