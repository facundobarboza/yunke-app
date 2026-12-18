# End-to-end tests (Maestro)

Flows in this folder drive the development build on a simulator or emulator.

## Prerequisites

- [Maestro CLI](https://docs.maestro.dev) installed (`brew install mobile-dev-inc/tap/maestro`).
- A development build of the app installed on the device (`npm run ios` / `npm run android`).
- Metro running on port 8082: `npx expo start --port 8082`.
- Android only: forward the port to the emulator with `adb reverse tcp:8082 tcp:8082`.

## Running

```sh
npm run e2e                          # every flow, on the only booted device
maestro --device <id> test .maestro  # pick a device when several are booted
maestro test -e METRO_PORT=8081 .maestro  # use another Metro port
```

`subflows/launch.yaml` opens the dev client connected to Metro, hides the dev tools
bubble (its window swallows taps along the top of the screen) and starts every flow
from the home route.

## Writing flows

- Prefer `id:` selectors (React Native `testID`) over text. Text matching is a
  case-insensitive regex, and iOS prefixes button labels with their icon glyph.
- Flows read live Supabase data, so assert structure (headers, sections, ids), not
  specific matches or players.
