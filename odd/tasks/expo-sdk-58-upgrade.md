Objective: upgrade the app from Expo SDK 56 to the latest stable SDK (58), one SDK at a time.
Branch: chore/expo-sdk-58 (fast-forward into main when done; no PR). Delivery: one commit per SDK hop plus follow-ups.
Test runner: none (verify with `npx expo-doctor`, `npx tsc --noEmit`, `npm run lint`, `npx expo prebuild --clean` + iOS simulator build).

## Specs

- S1: "hagamos el upgrade de SDK de Expo"
- S2: Target is the latest stable SDK, 58 (npm `latest` = 58.1.1 on 2026-12-02). Assumption: hop 56 -> 57 -> 58, as Expo recommends upgrading one SDK at a time.
- S3: Each hop leaves `npx expo-doctor`, `npx tsc --noEmit` and `npm run lint` passing (or no worse than the baseline).
- S4: Code that uses APIs removed or changed in SDK 57/58 is migrated (expo-router 58 migration guide, React Native 0.87 strict TypeScript API, `+html.tsx`).
- S5: The project is CNG (`ios/` and `android/` gitignored): `npx expo prebuild --clean` succeeds with the custom plugin `plugins/withMinPodDeploymentTarget`, and the app builds and launches on the iOS simulator.
- S6: Project docs point at the new SDK version (`AGENTS.md` docs URL).

## Tasks

- T1 [S2,S3] SDK 57 hop — route: inline — status: done (79c9366)
- T2 [S2,S3,S4] SDK 58 hop + code migrations — route: inline — status: done (883035e auth parser, f86ccc5 SDK 58)
- T3 [S5] Native prebuild and iOS simulator check — route: inline — status: done (see L11)
- T4 [S6] Docs update — route: inline — status: done (2f11546)

## Log

- L1 (2026-12-02, user): "hagamos el upgrade de SDK de Expo"
- L2: Baseline: expo ~56.0.24, RN 0.85.3, React 19.2.3, Node v26.13.1 (SDK 58 needs Node 22.13+/24.3+/26+). Changelogs read: SDK 57 (RN 0.86, no breaking changes; reanimated 4.5, worklets 0.10), SDK 58 (RN 0.88, React 19.3, iOS scene life cycle, strict RN TS API, router API removals, `ImageBackground` deprecated).
- L3: Risk: item 5 (dependencies). Independent verifier runs at feature end.
- L4: Baseline checks on SDK 56: tsc 0 errors, lint clean, expo-doctor 2 failures (Hermes V1 memory regression; top-level `splash` key not allowed by the app.json schema).
- L5: T1 SDK 57 (expo 57.0.34, RN 0.86.3): `expo install` also added the `expo-font` and `expo-status-bar` config plugins to app.json. tsc 0, lint clean, doctor only `splash` (Hermes regression fixed).
- L6: T2 SDK 58 (expo 58.1.1, RN 0.88.1, React 19.3.0). npm ERESOLVE: expo-router 58 turned `@expo/ui` into an optional peer and the stale 57 lock entries blocked resolution; fixed by dropping the `expo-router` and `@expo/ui` lock entries and reinstalling. `npm ci` exits 0.
- L7: T2 code migrations: 12 tsc errors from the RN strict TypeScript API (`ColorValue` and `useColorScheme()` now nullable, `Text['props']` gone, `ListEmptyComponent` rejects null) and the removed deep import `expo-auth-session/build/QueryParams` (package now has an `exports` map). `unstable_settings.initialRouteName` -> `anchor` (deprecated, warns in dev). `+html.tsx` renders `useServerDocumentContext()` nodes. `expo-auth-session` removed (only used for that deep import). The manual parser in reset-password already overwrote every key the removed parser produced, so parsed params are unchanged. After: tsc 0, lint clean, doctor only `splash`.
- L8: `expo export -p ios` bundles. `expo export -p web` fails in static rendering (`getValueWithKeyAsync is not a function`, expo-secure-store has no web implementation); reproduced the same failure on base 86b9d16 (SDK 56), so it predates the upgrade.
- L9: T3 `expo prebuild --clean -p ios` succeeds; `withMinPodDeploymentTarget` snippet present in the Podfile; `SceneDelegate.swift` generated. Stopped the stale Yunke Metro (SDK 56 CLI) on 8082; Nearby's Metro on 8081 untouched.
- L10: Follow-ups (not in scope): `ImageBackground` deprecated in RN 0.88 (`app/(tabs)/index.tsx`, `app/benefit/[id].tsx`); top-level `splash` in app.json conflicts with the `expo-splash-screen` plugin values (#010100 vs #ffffff), needs a product decision; iOS status bar follows the system appearance (`UIStatusBarStyleDefault`), not the in-app theme (pre-existing: no themed `StatusBar` in the root layout).
- L11: T3 `expo run:ios --port 8082` on iPhone 17 Pro: Build Succeeded (0 errors, 1 warning), bundle 1941 modules, app launches, home loads fonts, dark theme and Supabase data (sponsors). Only runtime warning: `ImageBackground is deprecated`. `xcrun simctl openurl booted "yunkeapp://reset-password?code=invalid-test-code"` opens the reset-password screen (deep links work through the new SceneDelegate).
- L12: Independent verifier (read-only) on 86b9d16..HEAD: no blockers. S1-S4, S6 PASS (tsc 0, lint clean, `expo install --check` up to date, `npm ls` exit 0, `expo export -p ios` OK, doctor only `splash`); S5 covered by L11. Parser probe old vs new over 20 URLs: 17 identical, 3 synthetic differences (`+` or raw tab/newline inside key names) that Supabase never emits and the screen never reads. Pre-existing advisories: malformed `%` in a deep link throws in both versions.
- L13: Native review assessed `high_risk` (escalated item 5); user chose "Saltear esta vez" (declined) on 2026-12-02. No review record created.
- L14 (2026-12-02, user): "si y sigamos con los pendientes" — fast-forwarded main to 0b8e1fc (not pushed).
- L15: Follow-up `ImageBackground` -> `View` + `Image` (99b642f). Gotcha: a local `require()` asset sets its intrinsic size as width/height, which beats `absoluteFill`, and `width: '100%'` resolves against the padded content box; fixed with insets 0 plus `width`/`height: undefined` (the same workaround ImageBackground applies). Home header verified on the simulator, identical to before; deprecation warning gone. Benefit hero (remote `uri`, no padding) verified by analysis only.
- L16: Follow-up status bar (e0ff8e8): a JS `<StatusBar>` has no effect because `UIViewControllerBasedStatusBarAppearance` is YES and the react-native-screens VC owns the style (default `auto` = system). Root Stack `statusBarStyle` now follows the in-app scheme; verified white status bar with in-app dark + system light.
- L17: Splash: the effective config is the `expo-splash-screen` plugin (white background, from the initial template). The top-level `splash` (#010100, imageWidth 578) was added on 2026-07-01 in b6e4e71 but never applied. Pending user decision.
- L18 (2026-12-02, user): chose "Blanco en claro, oscuro en dark". Moved the config into the `expo-splash-screen` plugin (`backgroundColor` #ffffff, `imageWidth` 578, `dark.backgroundColor` #010100) and removed the top-level key. `expo-doctor` 20/20. Rebuilt on the simulator: splash white in light, #010100 in dark, crest fully visible (splash.png has transparent margins).
- L19 (2026-12-02, user): "si, dale con el 1" (status bar over the home hero in light theme). Almost every screen opens with the dark `yunke.gradientHeader` in both themes, so the root Stack now defaults to `statusBarStyle: 'light'`; only `reset-password` (theme surface on top) follows the in-app theme. Verified on the simulator by temporarily setting `@yunke/theme-preference` to `light`: home shows a light status bar, reset-password a dark one; preference restored to `dark`.
- L20 (2026-12-02, user): "dale con el 3" (npm audit). `npm audit fix` bumped zod 3.25.76 -> 4.6.7 (GHSA-mrhx-c7xc-m3w5, high; only consumer `eslint-plugin-react-hooks`, which accepts `^4`). Lint, tsc, `npm ci`, expo-doctor 20/20 pass; an ESLint stdin probe still reports `react-hooks/rules-of-hooks`. Left as accepted risk: 3 moderate advisories from one chain, `expo` -> `@expo/fingerprint@0.22.0` -> `minimatch@10.2.6` (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). Even the latest `@expo/fingerprint` requires `^10.2.6`; npm's suggested fix is downgrading to expo 52. The tool runs at build time on the project's own glob patterns, so no untrusted input reaches it. Not overriding minimatch to 11 (major bump inside a build tool). Revisit when Expo bumps it.
