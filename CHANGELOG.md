# Changelog

All notable changes to the Fancy mobile starter kit are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0, a minor version
can break things. An app you already made does not change when the kit does.

## [Unreleased]

### Security

- New apps use a fixed glob release in Jest's development tools and coverage
  collection. Existing app behavior is unchanged.
  **Consumer action:** existing apps can update the glob overrides and lockfile
  from this kit, then run `npm ci`.

## [0.1.0] - 2026-12-30

### Added

- An Expo 58 app for iOS and Android with react-native-fancy: Home, a list with a detail screen, a
  form and Settings, in tabs with expo-router.
- Light, dark, or the same as the phone, and one file for the brand colours. A test fails when words
  on them are hard to read.
- An API client with a timeout and readable errors. Release builds take https only.
- An example backend with made-up data, for development only.
- All words in one file.
- Tests for the client, the example backend, the screens, the colours and the words; a check of the
  release bundles; and device tests that work the release build on an Android emulator and an iPhone
  simulator.
