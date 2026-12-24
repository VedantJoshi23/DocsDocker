-- What Vault needs in Supabase. Run it once in the SQL editor of the project.
-- The server holds only scrambled entries. A signed-in person can add to their
-- own and read them back. Nobody can change or delete any of them.

begin;

-- One line for each person: their keys, locked with their 12 words.
create table public.account (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  lock text not null check (length(lock) between 40 and 2000),
  made_at timestamptz not null default now()
);

-- Every change made on any of their phones, in the order in which it arrived.
create table public.change (
  account uuid not null default auth.uid() references public.account (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{32}$'),
  seq bigint not null,
  -- What relatives may see one day, and what only the person may see.
  body text not null check (length(body) between 40 and 1000000),
  secret text check (length(secret) between 40 and 1000000),
  added_at timestamptz not null default now(),
  primary key (account, id),
  unique (account, seq)
);

-- Numbers the changes of one person one after another. Without the lock, a phone
-- could see number 10 before number 9 is there, and never ask for 9 again.
create function public.number_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.account::text, 0));
  select coalesce(max(c.seq), 0) + 1 into new.seq
    from public.change c where c.account = new.account;
  new.added_at := now();
  return new;
end $$;
revoke execute on function public.number_change() from public, anon, authenticated;

create trigger number_change before insert on public.change
  for each row execute function public.number_change();

alter table public.account enable row level security;
alter table public.change enable row level security;

-- Supabase may give new tables wide rights by itself. Take all of them back first.
revoke all on public.account, public.change from public, anon, authenticated;
grant select, insert (lock) on public.account to authenticated;
grant select, insert (id, body, secret) on public.change to authenticated;

create policy "own account: read" on public.account
  for select to authenticated using (id = (select auth.uid()));
create policy "own account: add" on public.account
  for insert to authenticated with check (id = (select auth.uid()));
create policy "own changes: read" on public.change
  for select to authenticated using (account = (select auth.uid()));
create policy "own changes: add" on public.change
  for insert to authenticated with check (account = (select auth.uid()));

-- The documents themselves, each scrambled with a key of its own. Every person
-- has a folder. There is no rule for changing or deleting, so neither is allowed.
insert into storage.buckets (id, name, public, file_size_limit)
  values ('vault', 'vault', false, 26214400);

create policy "vault files: read" on storage.objects
  for select to authenticated using (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "vault files: add" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'vault'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f]{32}$'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
