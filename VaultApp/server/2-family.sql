-- Family sharing. Run it once in the SQL editor, after 1-sync.sql.
-- A person can let relatives read their entries, and one of them, the nominee,
-- add to them. The server decides who may; the entries stay scrambled.

begin;

alter table public.change
  -- Who added it. Empty means the person themselves.
  add column author uuid,
  -- The author's signature, which only their own phones can make.
  add column sig text check (sig ~ '^[0-9a-f]{128}$');
grant insert (sig) on public.change to authenticated;
create index signed_change on public.change (account) where sig is not null;

-- As before, and two things more: it notes the author, and once a person signs,
-- nothing unsigned is taken any more. Relatives could not trust it.
create or replace function public.number_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.account::text, 0));
  if new.sig is null and exists (
    select 1 from public.change c where c.account = new.account and c.sig is not null
  ) then
    raise exception 'Not signed' using errcode = 'VT001';
  end if;
  select coalesce(max(c.seq), 0) + 1 into new.seq
    from public.change c where c.account = new.account;
  new.added_at := now();
  new.author := nullif((select auth.uid()), new.account);
  return new;
end $$;
revoke execute on function public.number_change() from public, anon, authenticated;

-- Who may see whose entries. The letter holds the keys, locked for one relative.
create table public.share (
  owner uuid not null default auth.uid() references public.account (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{32}$'),
  relative uuid not null references public.account (id) on delete cascade,
  nominee boolean not null,
  letter text not null check (length(letter) between 40 and 4000),
  made_at timestamptz not null default now(),
  ended_at timestamptz,
  primary key (owner, id),
  check (owner <> relative)
);
create unique index one_share on public.share (owner, relative) where ended_at is null;
create unique index one_nominee on public.share (owner) where nominee and ended_at is null;
create index share_by_relative on public.share (relative);

alter table public.share enable row level security;
revoke all on public.share from public, anon, authenticated;
grant select, insert (id, relative, nominee, letter) on public.share to authenticated;

create policy "shares: both sides read" on public.share
  for select to authenticated
  using ((select auth.uid()) in (owner, relative));
create policy "shares: the owner adds" on public.share
  for insert to authenticated with check (owner = (select auth.uid()));

-- Ends one for good. Nothing else about a share can be changed.
create function public.end_share(which text) returns void
language sql security definer set search_path = '' as $$
  update public.share set ended_at = now()
    where owner = (select auth.uid()) and id = which and ended_at is null
$$;

-- What a relative may read. Only the nominee gets the second part, with ID and
-- bank details, although a relative could not open it anyway.
create function public.changes_of(whose uuid, above bigint, up_to int)
returns table (id text, seq bigint, body text, secret text, author uuid, sig text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.seq, c.body, case when s.nominee then c.secret end, c.author, c.sig
    from public.change c
    join public.share s on s.owner = c.account
    where c.account = whose and s.relative = (select auth.uid())
      and s.ended_at is null and c.seq > above
    order by c.seq limit least(up_to, 500)
$$;

-- What a nominee adds for somebody else.
create function public.add_for(whose uuid, changes jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.share s
      where s.owner = whose and s.relative = (select auth.uid())
        and s.nominee and s.ended_at is null
  ) then
    raise exception 'Not the nominee' using errcode = '42501';
  end if;
  insert into public.change (account, id, body, secret, sig)
    select whose, c.id, c.body, c.secret, c.sig
      from jsonb_to_recordset(changes) as c (id text, body text, secret text, sig text)
    on conflict (account, id) do nothing;
end $$;

revoke execute on function public.end_share(text),
  public.changes_of(uuid, bigint, int), public.add_for(uuid, jsonb)
  from public, anon;
grant execute on function public.end_share(text),
  public.changes_of(uuid, bigint, int), public.add_for(uuid, jsonb)
  to authenticated;

create policy "vault files: relatives read" on storage.objects
  for select to authenticated using (
    bucket_id = 'vault' and exists (
      select 1 from public.share s
        where s.owner::text = (storage.foldername(objects.name))[1]
          and s.relative = (select auth.uid()) and s.ended_at is null
    )
  );
create policy "vault files: the nominee adds" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'vault'
    and objects.name ~ '^[0-9a-f-]{36}/[0-9a-f]{32}$'
    and exists (
      select 1 from public.share s
        where s.owner::text = (storage.foldername(objects.name))[1]
          and s.relative = (select auth.uid()) and s.nominee and s.ended_at is null
    )
  );

commit;
