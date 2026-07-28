-- Plate Log v2 schema: mirrors src/lib/types.ts. auth.users (managed by
-- Supabase Auth) replaces the old localStorage "users" table; everything
-- else maps 1:1 onto the old localStorage tables.

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  age int,
  sex text check (sex in ('male', 'female')),
  height_cm numeric,
  weight_kg numeric,
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'very_active')),
  goal text check (goal in ('muscle_gain', 'fat_loss', 'recomposition', 'maintenance')),
  injury_notes text not null default '',
  back_injury_flag boolean not null default false,
  bmr int,
  tdee int,
  calorie_target int,
  protein_target_g int,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select
  to authenticated using ((select auth.uid ()) = id);

create policy "profiles_update_own" on public.profiles for update
  to authenticated using ((select auth.uid ()) = id)
  with check ((select auth.uid ()) = id);

-- New auth.users rows get a bare profile row (name only); onboarding fills
-- in the rest via profiles_update_own. security definer is required here —
-- the invoking role can't otherwise insert into public.profiles during the
-- signup transaction — kept minimal and search_path-locked per Supabase's
-- documented pattern for this exact trigger.
create function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user ();

-- ---------------------------------------------------------------------------
-- exercises (public read-only reference data, seeded separately)
-- ---------------------------------------------------------------------------
create table public.exercises (
  id text primary key,
  name text not null,
  muscle_group text not null,
  target text not null,
  equipment text not null,
  gif_url text not null,
  back_safe boolean not null default true
);

create index exercises_muscle_group_idx on public.exercises (muscle_group);
create index exercises_equipment_idx on public.exercises (equipment);

alter table public.exercises enable row level security;

create policy "exercises_select_all" on public.exercises for select
  to authenticated, anon using (true);

-- ---------------------------------------------------------------------------
-- programs
-- ---------------------------------------------------------------------------
create table public.programs (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create index programs_user_id_idx on public.programs (user_id);

alter table public.programs enable row level security;

create policy "programs_select_own" on public.programs for select
  to authenticated using ((select auth.uid ()) = user_id);

create policy "programs_insert_own" on public.programs for insert
  to authenticated with check ((select auth.uid ()) = user_id);

create policy "programs_update_own" on public.programs for update
  to authenticated using ((select auth.uid ()) = user_id)
  with check ((select auth.uid ()) = user_id);

create policy "programs_delete_own" on public.programs for delete
  to authenticated using ((select auth.uid ()) = user_id);

-- ---------------------------------------------------------------------------
-- program_days (owned via programs.user_id)
-- ---------------------------------------------------------------------------
create table public.program_days (
  id uuid primary key default gen_random_uuid (),
  program_id uuid not null references public.programs (id) on delete cascade,
  label text not null,
  "order" int not null default 0
);

create index program_days_program_id_idx on public.program_days (program_id);

alter table public.program_days enable row level security;

create policy "program_days_select_own" on public.program_days for select
  to authenticated using (
    exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid ()))
  );

create policy "program_days_insert_own" on public.program_days for insert
  to authenticated with check (
    exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid ()))
  );

create policy "program_days_update_own" on public.program_days for update
  to authenticated using (
    exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid ()))
  )
  with check (
    exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid ()))
  );

create policy "program_days_delete_own" on public.program_days for delete
  to authenticated using (
    exists (select 1 from public.programs p where p.id = program_id and p.user_id = (select auth.uid ()))
  );

-- ---------------------------------------------------------------------------
-- program_exercises (owned via program_days -> programs.user_id)
-- ---------------------------------------------------------------------------
create table public.program_exercises (
  id uuid primary key default gen_random_uuid (),
  program_day_id uuid not null references public.program_days (id) on delete cascade,
  exercise_id text not null references public.exercises (id),
  recommended_sets int not null,
  recommended_reps_low int not null,
  recommended_reps_high int not null,
  "order" int not null default 0
);

create index program_exercises_program_day_id_idx on public.program_exercises (program_day_id);
create index program_exercises_exercise_id_idx on public.program_exercises (exercise_id);

alter table public.program_exercises enable row level security;

create policy "program_exercises_select_own" on public.program_exercises for select
  to authenticated using (
    exists (
      select 1 from public.program_days d
      join public.programs p on p.id = d.program_id
      where d.id = program_day_id and p.user_id = (select auth.uid ())
    )
  );

create policy "program_exercises_insert_own" on public.program_exercises for insert
  to authenticated with check (
    exists (
      select 1 from public.program_days d
      join public.programs p on p.id = d.program_id
      where d.id = program_day_id and p.user_id = (select auth.uid ())
    )
  );

create policy "program_exercises_update_own" on public.program_exercises for update
  to authenticated using (
    exists (
      select 1 from public.program_days d
      join public.programs p on p.id = d.program_id
      where d.id = program_day_id and p.user_id = (select auth.uid ())
    )
  )
  with check (
    exists (
      select 1 from public.program_days d
      join public.programs p on p.id = d.program_id
      where d.id = program_day_id and p.user_id = (select auth.uid ())
    )
  );

create policy "program_exercises_delete_own" on public.program_exercises for delete
  to authenticated using (
    exists (
      select 1 from public.program_days d
      join public.programs p on p.id = d.program_id
      where d.id = program_day_id and p.user_id = (select auth.uid ())
    )
  );

-- ---------------------------------------------------------------------------
-- sessions
-- ---------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_day_id uuid not null references public.program_days (id) on delete cascade,
  date timestamptz not null default now(),
  status text not null check (status in ('in_progress', 'finished')) default 'in_progress',
  finished_at timestamptz
);

create index sessions_user_id_idx on public.sessions (user_id);
create index sessions_program_day_id_idx on public.sessions (program_day_id);

alter table public.sessions enable row level security;

create policy "sessions_select_own" on public.sessions for select
  to authenticated using ((select auth.uid ()) = user_id);

create policy "sessions_insert_own" on public.sessions for insert
  to authenticated with check ((select auth.uid ()) = user_id);

create policy "sessions_update_own" on public.sessions for update
  to authenticated using ((select auth.uid ()) = user_id)
  with check ((select auth.uid ()) = user_id);

create policy "sessions_delete_own" on public.sessions for delete
  to authenticated using ((select auth.uid ()) = user_id);

-- ---------------------------------------------------------------------------
-- session_sets (owned via sessions.user_id)
-- ---------------------------------------------------------------------------
create table public.session_sets (
  id uuid primary key default gen_random_uuid (),
  session_id uuid not null references public.sessions (id) on delete cascade,
  program_exercise_id uuid not null references public.program_exercises (id) on delete cascade,
  set_number int not null,
  weight numeric not null default 0,
  reps int not null default 0,
  confirmed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (session_id, program_exercise_id, set_number)
);

create index session_sets_session_id_idx on public.session_sets (session_id);
create index session_sets_program_exercise_id_idx on public.session_sets (program_exercise_id);

alter table public.session_sets enable row level security;

create policy "session_sets_select_own" on public.session_sets for select
  to authenticated using (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid ()))
  );

create policy "session_sets_insert_own" on public.session_sets for insert
  to authenticated with check (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid ()))
  );

create policy "session_sets_update_own" on public.session_sets for update
  to authenticated using (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid ()))
  )
  with check (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid ()))
  );

create policy "session_sets_delete_own" on public.session_sets for delete
  to authenticated using (
    exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid ()))
  );

-- ---------------------------------------------------------------------------
-- weigh_ins
-- ---------------------------------------------------------------------------
create table public.weigh_ins (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  date timestamptz not null default now(),
  weight_kg numeric not null
);

create index weigh_ins_user_id_idx on public.weigh_ins (user_id);

alter table public.weigh_ins enable row level security;

create policy "weigh_ins_select_own" on public.weigh_ins for select
  to authenticated using ((select auth.uid ()) = user_id);

create policy "weigh_ins_insert_own" on public.weigh_ins for insert
  to authenticated with check ((select auth.uid ()) = user_id);

create policy "weigh_ins_delete_own" on public.weigh_ins for delete
  to authenticated using ((select auth.uid ()) = user_id);
