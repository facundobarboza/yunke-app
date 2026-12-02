Objective: migrate screen data loading to React Query to remove the 12 react-hooks/set-state-in-effect findings.
Branch: main (user prefers direct commits to main, no PRs). Delivery: one commit per slice, pushed after simulator check.
Test runner: none (verify with `npx tsc --noEmit`, `npm run lint`, iOS simulator with admin session).

## Specs

- S1: "armar un plan para la migración a React Query" — plan approved by the user ("si") on 2026-12-02.
- S2: Follow the existing pattern: query functions per domain in `src/lib/queries/<domain>.ts`, hooks in `src/hooks/`, keys like `['beneficios', id]` (see `src/hooks/useFeatureFlag.ts`).
- S3: Read-only screens (`app/benefits.tsx`, `app/benefit/[id].tsx`, `app/sponsor/[id].tsx`, `app/player/[id].tsx`) load data with `useQuery`; no set-state-in-effect left in them.
- S4: Admin forms (`app/admin/create-{benefit,sponsor,player,match,permission,role}.tsx`) split into a container (useQuery + spinner) and a form that initializes its state from props; writes use `useMutation` + `invalidateQueries`.
- S5: `app/attendance.tsx` loads with `useQuery` keyed by category and date; save uses `useMutation`.
- S6: `app/reset-password.tsx` is deep-link session handling, not data loading; decide whether it stays as a documented exception.
- S7: Behavior unchanged: same queries, same UI, same loading and empty states.

## Tasks

- T1 [S2,S3,S7] Read-only screens — route: delegated (context backstop) — status: done (commit: see L3)
- T2 [S2,S4,S7] Admin forms — route: delegated, 3 parallel writers with disjoint surfaces (A benefit+sponsor, B player+match, C permission+role) — status: done (see L5)
- T3 [S2,S5,S7] Attendance — route: delegated (context backstop) — status: done (see L7)
- T4 [S6] reset-password decision — route: inline — status: done (documented exception, see L8)

## Log

- L1 (2026-12-02, user): "dale" to "te propongo armar un plan para la migración a React Query antes de tocar código"; then "si" to "¿Arranco con la tanda 1, las pantallas de solo lectura?"
- L2: Baseline lint 12 problems, all set-state-in-effect (create-* x6, attendance, benefit/[id], benefits, player/[id], reset-password, sponsor/[id]).
- L3 (2026-12-02): T1 done. Hooks useBeneficios/useBeneficio/useSponsor(+Gallery)/useJugador(+Fotos); query fns in src/lib/queries/{beneficios,sponsors,jugadores}.ts. Query fns return null/[] on error (no throw) because the default QueryClient retries 3x and would delay not-found/empty states; behavior unchanged (S7). Lint 12 -> 8. Simulator: benefits list, benefit detail, player detail, sponsor detail load. Incident: during testing the admin sponsors visibility toggle for "Nodo" was tapped by mistake and reverted ~10s later.
- L4 (2026-12-02, user): "Arranca con la tanda 2". Write tests: edit a field and restore it.
- L5 (2026-12-02): T2 done in 3 commits (benefit+sponsor, player+match, permission+role). Lint 8 -> 2 (attendance, reset-password). Simulator: all six forms load; saving an unchanged benefit succeeded. Roles list and create-role permissions list are empty for the admin user both before and after the change (pre-existing RLS/data issue, not a regression; verified with git stash differential). Pre-existing warning: icon "music-note-outline" stored for a benefit is not a valid Ionicons name.
- L6 (2026-12-02, user): "si" to start T3. Also fixed separately: RBAC tables had RLS with 0 policies; migration 023 (b9465f7) restores the 009 policies.
- L7 (2026-12-02): T3 done. Queries in src/lib/queries/asistencias.ts, hooks in src/hooks/useAsistencia.ts; AttendanceList child keyed by categoria-fecha initializes the editable map from props. Lint 2 -> 1 (reset-password). Simulator: initial load, category change, date change and toggling load correctly; save NOT exercised (it would create records on dates without attendance). Found pre-existing bug, same as before the change: the first tap on an unmarked player does nothing because the map has undefined (not null) for unmarked players.
- L8 (2026-12-02): T4 done. reset-password stays a documented exception: its effect syncs with external systems (deep link + one-shot Supabase session exchange) and only sets state after awaiting; one eslint-disable-next-line with the reason. Its onAuthStateChange callback made synchronous (no awaits inside). Lint 1 -> 0. Also fixed attendance toggle first-tap bug (aad3e0c). Pending outside this feature: benefit icon "music-note-outline" invalid; fix_enable_rls_all_tables.sql still enables RLS on tables without policies. Feature closed.
- L9 (2026-12-02): Attendance save verified on the simulator (asistencias table was empty): saved Primera Femenina on 2026-12-01 with 1 present, the success Alert showed, and reopening loaded 1/15 present and 14 absent from the database. The 15 test rows were deleted by the user in the SQL Editor; the screen shows 0/15 again.
