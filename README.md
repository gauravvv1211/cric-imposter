<<<<<<< HEAD
# Cricket Imposter

A realtime multiplayer cricket social deduction game built with React, Vite, Tailwind CSS, Framer Motion, Supabase, and Supabase Realtime.

## Setup

1. Create a Supabase project.
2. Run the SQL below in the Supabase SQL editor.
3. Enable realtime for `rooms`, `players`, and `messages` in Supabase Database > Replication.
4. Copy `.env.example` to `.env.local` and fill in your project URL and anon key.
5. Run the app:

```bash
npm install
npm run dev
```

## Supabase Schema

```sql
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  host_player_id uuid,
  status text not null default 'waiting' check (status in ('waiting', 'revealing', 'describing', 'voting', 'finished')),
  num_players integer not null check (num_players between 3 and 8),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  current_turn_index integer not null default 0,
  normal_cricketer text,
  imposter_cricketer text,
  imposter_player_id uuid,
  winner text check (winner in ('players', 'imposter') or winner is null),
  voting_deadline timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  name text not null,
  is_ready_to_vote boolean not null default false,
  voted_for uuid,
  is_eliminated boolean not null default false,
  turn_order integer,
  description text,
  joined_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  player_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.rooms
  add constraint rooms_host_player_fk foreign key (host_player_id) references public.players(id) on delete set null;

alter table public.rooms
  add constraint rooms_imposter_player_fk foreign key (imposter_player_id) references public.players(id) on delete set null;

alter table public.players
  add constraint players_voted_for_fk foreign key (voted_for) references public.players(id) on delete set null;

alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.messages;
```

For quick hosted playtests, the simplest policy is anonymous client access scoped to these three game tables:

```sql
alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.messages enable row level security;

create policy "rooms are playable by anon users" on public.rooms
for all using (true) with check (true);

create policy "players are playable by anon users" on public.players
for all using (true) with check (true);

create policy "messages are playable by anon users" on public.messages
for all using (true) with check (true);
```

## Deployment

Deploy to Vercel as a Vite app and add these environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The included `vercel.json` rewrites all routes to `index.html` so refreshes work on deep links.
=======
# Cric_Imposter
Real-time multiplayer cricket social deduction game built with React, Vite, Tailwind CSS, and Supabase. Find the player with the different cricketer before time runs out.
>>>>>>> acfb3c07d7f69160b38d590d8a795ae69f8c6459
