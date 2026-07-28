# Prompt for Claude Code — Gym Tracker App Rebuild

Copy everything below into Claude Code as your starting instruction.

---

## Context

Build a gym training tracker web app called **Plate Log**. I'm rebuilding an existing single-file HTML prototype into a proper app. Build it in **two versions**, but only implement **Version 1 now**. Design the data model so Version 2 is a clean migration, not a rewrite.

**Tech stack:** Next.js (App Router) + TypeScript + Tailwind CSS. Use Recharts for charts. This stack is required because Version 2 needs to deploy cleanly to Vercel and integrate with Supabase later.

---

## Version 1 — Static / Local-only (BUILD THIS NOW)

### 1. Auth (local only, no real backend)
- Simple login/signup screen. No real security is required — store credentials and session state in `localStorage`. This just gates onboarding and separates profiles on a shared device.
- On first login, run an **onboarding flow** that collects:
  - Name, age, sex, height (cm), weight (kg)
  - Activity level (sedentary / light / moderate / very active)
  - Goal (muscle gain / fat loss / recomposition / maintenance)
  - Any injury flags (freeform text + a checkbox for "avoid high spinal-load exercises" — this should filter/flag the exercise picker later)
- From these inputs, calculate and display estimated **BMR, TDEE, and a daily calorie/protein target** (Mifflin-St Jeor for BMR is fine). Store this on the profile and let the user recalculate if they update their stats later.

### 2. Exercise library
- Source exercise data and demo GIFs from this GitHub repo: `https://github.com/hasaneyldrm/exercises-dataset`
  - The dataset JSON is at `data/exercises.json` in that repo (fetch via `raw.githubusercontent.com`).
  - Each entry has a name, target muscle/category, equipment, and a `gif_url` pointing to an animated demo.
  - **Important:** GIFs must be fetched and embedded (e.g., base64 or proxied/cached) rather than hot-linked directly in `<img>` tags if you hit any loading issues in the deploy environment — hotlinking from `raw.githubusercontent.com` works in a normal browser but confirm it renders correctly in the target deploy environment before assuming it's fine.
- Build a searchable/filterable exercise picker: filter by muscle group, equipment available (e.g. barbell, dumbbell, machine, cable, bodyweight), and a "back-safe" tag (flag exercises with high spinal loading — deadlifts, heavy barbell rows, standing overhead press, loaded spinal flexion — as "use caution" if the user's profile flagged a back injury).

### 3. Program builder
- Let the user build their own weekly split from scratch: add training days (e.g. Day 1, Day 2...), name each day (e.g. "Upper", "Lower", "Arms & Cardio").
- For each day, the user picks exercises from the library search/filter above.
- When an exercise is added to a day, show a **recommended sets/reps range**, derived from a simple lookup table keyed by exercise category and the user's stated goal:
  - Strength goal → lower reps (4–6), longer rest
  - Hypertrophy/muscle gain → 8–12 reps, moderate rest
  - Endurance/fat loss → 12–20 reps, shorter rest
  - Isolation/accessory movements → default to higher rep ranges regardless of goal
- User can override the recommended sets/reps per exercise before saving the day to their program.
- Program should be fully editable later (add/remove/reorder exercises and days).

### 4. Session logging
- On workout day, the user opens that day's program and logs actual weight/reps per set.
- **Per-exercise save**: each exercise has its own "Save exercise" action that commits immediately (don't make the user wait until the whole workout is done to avoid losing data).
- **Autosave drafts**: as the user types into any weight/rep field, debounce-save a draft so no data is lost if the tab/app closes mid-session.
- A "Finish session" action closes out the day, timestamps it, and writes it into session history.
- Each exercise card should show the user's last logged numbers for that exercise as a reference target.

### 5. Analytics
- A dashboard with charts (Recharts):
  - Per-exercise weight/volume progression over time (line chart)
  - Weekly and monthly training volume (bar chart) — total sets or total weight moved
  - Body weight trend if the user logs periodic weigh-ins (add a simple weigh-in log separate from workout sessions)
- Let the user filter analytics by exercise, by day-type, and by a date range (week / month / all-time).

### 6. Data model (design this so it maps 1:1 onto SQL tables for Version 2)
Structure `localStorage` data as if it were normalized relational tables, e.g.:
```
users            { id, name, email, createdAt }
profiles         { userId, age, sex, heightCm, weightKg, activityLevel, goal, backInjuryFlag, bmr, tdee }
exercises        { id, name, muscleGroup, equipment, gifUrl, backSafe }
programs         { id, userId, name }
programDays      { id, programId, label, order }
programExercises { id, programDayId, exerciseId, recommendedSets, recommendedRepsLow, recommendedRepsHigh, order }
sessions         { id, userId, programDayId, date, status }  // status: in_progress | finished
sessionSets      { id, sessionId, programExerciseId, setNumber, weight, reps }
weighIns         { id, userId, date, weightKg }
```
Keep this schema explicit in code (types/interfaces), even though it's just serialized into `localStorage` for now — this is what gets translated directly into Supabase tables in Version 2.

---

## Version 2 — Supabase + Vercel (DO NOT BUILD YET — just be aware of it)

When I ask for Version 2 later, the plan is:
- Replace localStorage persistence with **Supabase** (Postgres + Auth + Row Level Security), using the same schema defined above as the actual SQL tables.
- Replace the mock local login with **Supabase Auth** (email/password, or email magic link).
- Add RLS policies so each user only reads/writes their own rows.
- Deploy to **Vercel**, with Supabase project env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) configured there.
- Exercise library table can be seeded once into Supabase (public read-only table) instead of being fetched from GitHub on every load.

Please structure Version 1's code (data access layer especially) behind a clean abstraction (e.g. a `lib/data/*` module with functions like `getSessions()`, `saveSet()`, `finishSession()`) so that swapping the localStorage implementation for Supabase calls in Version 2 doesn't require touching UI components.

---

## Build order for this session
1. Scaffold the Next.js + TypeScript + Tailwind project.
2. Build the data layer (types + localStorage-backed functions) per the schema above.
3. Build auth/onboarding flow + BMR/TDEE calculation.
4. Build exercise library fetch + search/filter UI, pulling from the GitHub dataset.
5. Build program builder (days + exercise picker + recommended sets/reps).
6. Build session logging screen (per-exercise save, autosave drafts, finish session).
7. Build analytics dashboard (Recharts).
8. Polish styling — dark, athletic/gym aesthetic, mobile-first since this will mainly be used on a phone at the gym.
