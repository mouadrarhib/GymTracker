# Plate Log

A dark, mobile-first gym training tracker. This is **Version 1**: fully client-side, with a
localStorage-backed data layer designed to map 1:1 onto Supabase tables for Version 2.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4 + Recharts.

## Getting started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No account or backend needed — sign up
locally and everything is stored in your browser.

## Regenerating the exercise dataset

`src/data/exercises.json` is a slimmed-down snapshot of
[hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset), fetched and
transformed by `scripts/build-exercises.mjs` (adds the `backSafe` caution flag, drops non-English
instruction text to keep the bundle small). Re-run it to refresh:

```bash
node scripts/build-exercises.mjs
```

Exercise demo GIFs are proxied through `/api/media/[...path]` rather than hotlinked from
`raw.githubusercontent.com` directly.

## Architecture

- `src/lib/types.ts` — the relational schema (users, profiles, exercises, programs, programDays,
  programExercises, sessions, sessionSets, weighIns), kept explicit even though it's serialized
  into localStorage today.
- `src/lib/data/*` — the data access layer (`getSessions()`, `saveSet()`, `finishSession()`, etc.).
  UI components only ever call through this layer, so swapping localStorage for Supabase calls in
  Version 2 shouldn't require touching components.
- `src/lib/hooks/useLocalData.ts` — reads localStorage as a `useSyncExternalStore` external store
  (a version counter, not the data itself) instead of mirroring it into component state via
  `useEffect`/`setState`. Avoids SSR/hydration mismatches and keeps every reader in sync
  automatically whenever any part of the app writes to storage.

## Version 2 (not built yet)

Swap the localStorage implementation in `src/lib/data/*` for Supabase (Postgres + Auth + RLS),
using the same schema as the actual SQL tables, and deploy to Vercel.
