Objective: ship a working web version of the app for fans and members (socios); the admin panel stays mobile-only for now.
Branch: feat/web-fans (fast-forward into main when done; no PR). Delivery: one commit per task.
Test runner: none (verify with `npx tsc --noEmit`, `npm run lint`, `npx expo export -p web` and the web dev server in a browser; native unchanged on the iOS simulator).

## Specs

- S1: "vamos con el alcance para hinchas y socios de momento. Mas adelante vemos lo del panel de admin"
- S2: `npx expo export -p web` succeeds (today it fails: `TypeError: n.default.getValueWithKeyAsync is not a function`, from `expo-secure-store` in `src/supabase.ts` during static rendering in Node). Assumption: keep `web.output: "static"` for SEO on public pages.
- S3: Fans and members can use on web what they use on the phone: home, calendar, team, player, sponsor, benefits, login/profile and edit profile (including the avatar upload).
- S4: Admin screens (`app/admin/*`) and attendance (`app/attendance.tsx`, staff only) are out of scope on web. Assumption: on web their profile menu entries are hidden and the screens show a "available only in the mobile app" notice instead of breaking.
- S5: Layout adapts to wide screens (desktop and iPad): content with a max width and centered, 2-3 column grids for lists (sponsors, benefits, players), navigation suited to wide screens (Router 58 `Tabs` `tabBarPosition`). Breakpoints by width, not by platform.
- S6: Native behavior (iOS/Android) stays unchanged.

## Tasks

- T1 [S2] inline: web-safe session storage in the Supabase client; web export passes. Status: done (see Log L3).
- T2 [S4] inline: admin and attendance gated on web (hidden entries + notice). Status: done, browser check in T4 (see Log L4).
- T3 [S3] inline: avatar upload in edit profile works on web (no `expo-file-system/legacy` on web). Status: pending.
- T4 [S3] inline: browser smoke test of every fan/member screen; fix what breaks. Status: in progress, public screens pass (ed30249); login, session persistence and edit profile pending a test account (see Log L7).
- T5 [S5] inline: responsive layout for wide screens. Status: pending.

## Log

- L1 (2026-12-18, user): "vamos con el alcance para hinchas y socios de momento. Mas adelante vemos lo del panel de admin"
- L2: Baseline: `npx expo export -p web` bundles (client and server) but static rendering crashes in `supabase.auth` init via `SecureStore.getItemAsync` (no web implementation). datetimepicker and `expo-file-system/legacy` do not break the bundle; datetimepicker is only used in attendance and admin forms (out of scope). Every admin screen is wrapped in `AdminGuard`; attendance uses `RequirePermission` directly. Pending later: hosting target (EAS Hosting or other), reset-password link handling on web.
- L3: T1 done. `src/lib/auth/sessionStorage.ts` (SecureStore, native) + `sessionStorage.web.ts` (localStorage; empty store when `window` is undefined during static rendering). `src/supabase.ts` uses `authSessionStorage` and turns `autoRefreshToken` off only during server rendering. `npx expo export -p web` now exports 31 HTML pages; tsc and lint clean. Session persistence in a real browser is checked in T4.
- L4: T2 done. New `src/components/MobileOnly.tsx` (children on native; on web a "Disponible solo en la app" notice with "Volver al perfil"). `AdminGuard` (all 13 admin screens) and `app/attendance.tsx` wrap their guard in it. Profile: admin menu hidden on web; admins see a one-line note instead. tsc and lint clean. T1 also fixes the Metro dev server crash on web requests (engram #985).
- L5 (2026-12-18): T4 blocked by an external cause. Web dev server (`npx expo start --web --port 8082`) renders the tabs and no longer crashes, but every Supabase query fails with `TypeError: Failed to fetch`. `host waefxlbwztmjmlsxajuk.supabase.co` -> NXDOMAIN (also via 1.1.1.1); curl exit 6. Same host as `EXPO_PUBLIC_SUPABASE_URL`, so native is affected too. Likely the project is paused or removed: the user must restore it in the Supabase dashboard. Side finding: home keeps the spinner when queries fail (no error state), pre-existing.
- L6: Native review of T1+T2 (lineage review-a69508dec5a7b550, 4 lenses, consent granted): approved and acknowledged. Non-blocking findings to address later: 3 WARNINGs that `localStorage` access in `sessionStorage.web.ts` can throw (storage disabled or blocked) with no guard; suggestions: duplicated admin header in profile, `isServerRender` exported from the native module, no automated platform assertions.
- L7 (2026-12-18): User restored the Supabase project ("listo"). Browser smoke test (desktop width): home, calendar, benefits, benefit detail, sponsor, team, player, profile login form OK; `/admin/players` shows the MobileOnly notice (T2 verified). Fixed in ed30249: (a) Expo Router 58 redirects a focused hidden tab (`href: null` -> `hidden`, `useVisibleTabsWithRedirect`) to the initial tab, so the roster was unreachable on every platform since the SDK 58 upgrade: `app/(tabs)/team.tsx` moved to `app/team.tsx` (same `/team` URL) with a back button (falls back to `/` without history); (b) `Montserrat_500Medium` was used (16 files) but never loaded: serif on web, system font on native; (c) `{str && (...)}` rendered `''` inside a View for empty strings: "Unexpected text node" on the sponsor page; coerced with `!!` in sponsor, player, team, calendar, home. Native check of (a) on the iOS simulator still pending. For T5: header back button touches the top edge on web (`insets.top` = 0), home header photo does not cover the right edge at desktop width.
