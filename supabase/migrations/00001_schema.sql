-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Table: lionel_blocks
create table public.lionel_blocks (
  id text primary key, -- e.g., 'monday_morning', 'sunday_evening'
  key text unique not null, -- e.g., 'monday-morning', 'sunday-evening'
  title text not null, -- e.g., 'Monday Morning Lionel'
  day_of_week int not null, -- 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  period text not null, -- 'morning' or 'evening'
  label text not null, -- e.g. 'Monday Morning'
  nickname text, -- e.g. 'The Closer'
  accent text not null, -- UI Accent Hex color
  start_minute int not null, -- e.g. 360 (6:00am)
  end_minute int not null -- e.g. 840 (2:00pm)
);

-- Pre-populate the 14 Lionels
insert into public.lionel_blocks (id, key, title, day_of_week, period, label, nickname, accent, start_minute, end_minute) values
  ('sunday_morning', 'sunday-morning', 'Sunday Morning Lionel', 0, 'morning', 'Sunday Morning', 'The Saint', '#ffb703', 360, 840),
  ('sunday_evening', 'sunday-evening', 'Sunday Evening Lionel', 0, 'evening', 'Sunday Evening', 'The Planner', '#8ecae6', 960, 1440),
  ('monday_morning', 'monday-morning', 'Monday Morning Lionel', 1, 'morning', 'Monday Morning', 'The Builder', '#ffb703', 360, 840),
  ('monday_evening', 'monday-evening', 'Monday Evening Lionel', 1, 'evening', 'Monday Evening', 'The Executor', '#8ecae6', 960, 1440),
  ('tuesday_morning', 'tuesday-morning', 'Tuesday Morning Lionel', 2, 'morning', 'Tuesday Morning', 'The Architect', '#ffb703', 360, 840),
  ('tuesday_evening', 'tuesday-evening', 'Tuesday Evening Lionel', 2, 'evening', 'Tuesday Evening', 'The Streamer', '#8ecae6', 960, 1440),
  ('wednesday_morning', 'wednesday-morning', 'Wednesday Morning Lionel', 3, 'morning', 'Wednesday Morning', 'The Solver', '#ffb703', 360, 840),
  ('wednesday_evening', 'wednesday-evening', 'Wednesday Evening Lionel', 3, 'evening', 'Wednesday Evening', 'The Synthesizer', '#8ecae6', 960, 1440),
  ('thursday_morning', 'thursday-morning', 'Thursday Morning Lionel', 4, 'morning', 'Thursday Morning', 'The Operator', '#ffb703', 360, 840),
  ('thursday_evening', 'thursday-evening', 'Thursday Evening Lionel', 4, 'evening', 'Thursday Evening', 'The Maestro', '#8ecae6', 960, 1440),
  ('friday_morning', 'friday-morning', 'Friday Morning Lionel', 5, 'morning', 'Friday Morning', 'The Closer', '#ffb703', 360, 840),
  ('friday_evening', 'friday-evening', 'Friday Evening Lionel', 5, 'evening', 'Friday Evening', 'The Philosopher', '#8ecae6', 960, 1440),
  ('saturday_morning', 'saturday-morning', 'Saturday Morning Lionel', 6, 'morning', 'Saturday Morning', 'The Restorer', '#ffb703', 360, 840),
  ('saturday_evening', 'saturday-evening', 'Saturday Evening Lionel', 6, 'evening', 'Saturday Evening', 'The Creator', '#8ecae6', 960, 1440);

-- Table: responsibilities
create table public.responsibilities (
  id uuid primary key default uuid_generate_v4(),
  block_key text not null references public.lionel_blocks(key) on delete cascade,
  title text not null,
  start_minute int, -- Optional start minute within shift
  end_minute int, -- Optional end minute within shift
  notes text,
  created_at timestamptz default now()
);

-- Pre-populate recurring responsibilities
insert into public.responsibilities (block_key, title, start_minute, end_minute, notes) values
  ('tuesday-evening', 'Weekly Livestream', 1020, 1140, 'Livestream at 5:00pm EST (1020 minutes from midnight)'),
  ('thursday-evening', 'Piano Lessons', 1080, 1260, 'Piano lessons from 6:00-9:00pm EST'),
  ('sunday-morning', 'Church', 570, 810, 'Church from 9:30am to 1:30pm EST');

-- Table: task_logs
create table public.task_logs (
  id uuid primary key default uuid_generate_v4(),
  block_key text not null references public.lionel_blocks(key) on delete cascade,
  task_name text not null,
  duration_minutes int not null,
  logged_at timestamptz not null default now(),
  shift_status text not null default 'active', -- 'active' | 'nap' | 'sleep'
  source text not null default 'agent', -- 'agent' | 'web'
  created_at timestamptz default now()
);

-- Indexes for performance
create index idx_responsibilities_block_key on public.responsibilities(block_key);
create index idx_task_logs_block_key on public.task_logs(block_key);
create index idx_task_logs_logged_at on public.task_logs(logged_at);

-- Row Level Security (RLS) setup (Optional, we bypass with service_role in backend)
alter table public.lionel_blocks enable row level security;
alter table public.responsibilities enable row level security;
alter table public.task_logs enable row level security;
