create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  style text not null check (char_length(style) <= 40),
  prompt text not null check (char_length(prompt) <= 1000),
  image_url text not null check (char_length(image_url) <= 2048),
  created_at timestamptz not null default now()
);
alter table public.generation_history enable row level security;
create policy "Users read own history" on public.generation_history
for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own history" on public.generation_history
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete own history" on public.generation_history
for delete to authenticated using (auth.uid() = user_id);
