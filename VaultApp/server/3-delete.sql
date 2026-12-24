-- Deleting a document for ever. Run it once in the SQL editor, after 2-family.sql.
-- Until now nobody could remove anything. Now a person can remove their own
-- files and entries, and still nobody else's. A nominee cannot.

begin;

-- Vault removes files through Supabase's file service, which asks this rule.
create policy "vault files: the owner removes" on storage.objects
  for delete to authenticated using (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Removes entries of the person who asks, and answers which of the given files
-- are still there: the file service does not say so if it leaves one out.
-- The newest entry always stays, or its number would be given out twice and
-- other phones would miss what comes next.
create function public.erase(ids text[], files text[]) returns setof text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  delete from public.change c
    where c.account = me and c.id = any (ids)
      and c.seq < (select max(n.seq) from public.change n where n.account = me);
  return query select f from unnest(files) as f
    where exists (
      select 1 from storage.objects o
        where o.bucket_id = 'vault' and o.name = me::text || '/' || f
    );
end $$;
revoke execute on function public.erase(text[], text[]) from public, anon;
grant execute on function public.erase(text[], text[]) to authenticated;

commit;
