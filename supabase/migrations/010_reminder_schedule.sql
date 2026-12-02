-- The reminder emails run on a schedule inside the database: every hour, pg_cron calls the
-- dispatch-reminders Edge Function. The function does nothing before 9 AM New York time, then
-- queues and sends that day's reminders. Later runs retry anything that failed.
--
-- The job reads two Vault secrets that the deploy sets with configure_reminder_job(), so no URL
-- or secret lives in the repo. Until both exist, each run does nothing.
begin;

-- Called by the deploy: store where the Edge Functions live and the secret the job sends.
create or replace function public.configure_reminder_job(p_functions_url text,p_secret text) returns void language plpgsql set search_path=public,pg_temp as $$
declare url text:=rtrim(p_functions_url,'/'); sid uuid; begin
 if url !~ '^https?://[^/?#@]+(/[^?#]*)?$' then raise exception 'Use the Edge Functions URL, like https://<ref>.supabase.co/functions/v1'; end if;
 if length(coalesce(p_secret,''))<32 then raise exception 'The reminder secret must be at least 32 characters'; end if;
 select id into sid from vault.secrets where name='complyete_functions_url';
 if sid is null then perform vault.create_secret(url,'complyete_functions_url','Edge Functions URL for the reminder job');
 else perform vault.update_secret(sid,url); end if;
 select id into sid from vault.secrets where name='reminder_cron_secret';
 if sid is null then perform vault.create_secret(p_secret,'reminder_cron_secret','Secret the reminder job sends to dispatch-reminders');
 else perform vault.update_secret(sid,p_secret); end if;
end $$;
revoke execute on function public.configure_reminder_job(text,text) from public,anon,authenticated,service_role;

-- The schedule itself. Skipped where pg_cron and pg_net aren't installed (the in-memory database check).
do $$ begin
 if not exists(select 1 from pg_available_extensions where name='pg_cron')
  or not exists(select 1 from pg_available_extensions where name='pg_net')
  or to_regclass('vault.decrypted_secrets') is null then
  raise notice 'pg_cron, pg_net or Vault is missing, so the reminder schedule was not added';
  return;
 end if;
 create extension if not exists pg_cron;
 create extension if not exists pg_net with schema extensions;
 -- Scheduling under the same name again replaces the job, so this is safe to rerun.
 perform cron.schedule('complyete-dispatch-reminders','0 * * * *',$job$
  select net.http_post(
   url:=(select decrypted_secret from vault.decrypted_secrets where name='complyete_functions_url')||'/dispatch-reminders',
   headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='reminder_cron_secret')),
   body:='{}'::jsonb,
   timeout_milliseconds:=60000)
  where exists(select 1 from vault.decrypted_secrets where name='complyete_functions_url')
   and exists(select 1 from vault.decrypted_secrets where name='reminder_cron_secret');
 $job$);
end $$;
commit;
