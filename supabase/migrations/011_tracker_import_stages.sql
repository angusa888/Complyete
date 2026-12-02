-- Importing Thadd's tracker: finished jobs come in as Completed, each project keeps its town prefix,
-- and people already on the team keep the jobs the tracker gave them.
begin;

-- A job finished before Complyete has no completion time in the app, so it may be Completed without one.
alter table public.projects drop constraint projects_check;
alter table public.projects add constraint projects_completed_at_check check (
 case when status='Completed' then completed_at is not null or historical_completed_unverified else completed_at is null end);

-- Completing a project still checks its paperwork. Two exceptions, both for jobs finished before Complyete:
--  * the tracker import may create them as Completed, marked historical_completed_unverified;
--  * editing one later keeps it that way, instead of re-checking work the app never tracked.
create or replace function public.guard_project_completion() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare errors text[]; begin
 if new.status='Completed' then
  if tg_op='UPDATE' and old.status='Completed' and old.historical_completed_unverified then
   new.completed_at:=old.completed_at; new.completed_by:=old.completed_by; new.historical_completed_unverified:=true;
  elsif tg_op='INSERT' and new.historical_completed_unverified and current_setting('complyete.tracker_import',true)='on' then
   new.completed_at:=null; new.completed_by:=null;
  else
   if tg_op='INSERT' then raise exception 'Create the project before completing it'; end if;
   errors:=public.project_completion_errors(new.id);
   if cardinality(errors)>0 then raise exception '%',array_to_string(errors,'; '); end if;
   new.completed_at:=coalesce(old.completed_at,now()); new.completed_by:=coalesce(old.completed_by,public.require_active_staff()); new.historical_completed_unverified:=false;
  end if;
 else new.completed_at:=null; new.completed_by:=null; end if;
 if tg_op='UPDATE' and old.proposal_accepted_date is not null and new.proposal_accepted_date is null and exists(select 1 from public.tasks where project_id=new.id and requires_proposal and status in ('In progress','Completed')) then raise exception 'Post-proposal work already started; preserve acceptance or reset those tasks first'; end if;
 return new;
end $$;

-- Tracker import (from 006). Stage rules:
--  * the COMPLETED sheet's jobs are Completed (its Status column is often stale), except Inactive ones;
--  * a row whose own status is Completed is Completed;
--  * anything else keeps its tracker stage, or Waiting when the label isn't a stage.
-- Completed ones stay flagged historical_completed_unverified, since the app never checked their paperwork.
create or replace function public.import_tracker_row(p_run_id uuid,p_row jsonb) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare pid uuid; cid bigint; label text; mapped jsonb; person text; sid uuid; stage text; status text; begin
 perform 1 from public.import_runs where id=p_run_id for update;
 if not found then raise exception 'Import run not found'; end if;
 select project_id into pid from public.import_rows where import_run_id=p_run_id and source_sheet=p_row->>'source_sheet' and source_row=(p_row->>'source_row')::integer;
 if pid is not null then return pid; end if;
 mapped:=p_row->'mapped_values'; label:=nullif(btrim(mapped->>'client_name'),'');
 if label is not null then
  -- Serialize client grouping across all imports. Only exact trimmed labels match.
  perform pg_advisory_xact_lock(hashtextextended('import-client:' || label,0));
  select id into cid from public.clients where name=label and archived_at is null order by id limit 1;
  if cid is null then insert into public.clients(name) values(label) returning id into cid; end if;
 end if;
 stage:=public.project_stage_from_label(mapped->>'original_status');
 status:=case
  when coalesce((mapped->>'historical_completed_unverified')::boolean,false) and p_row->>'source_sheet'='Project Tracker (COMPLETED)' and stage is distinct from 'Inactive' then 'Completed'
  when coalesce((mapped->>'historical_completed_unverified')::boolean,false) and stage='Completed' then 'Completed'
  else coalesce(nullif(stage,'Completed'),'Waiting') end;
 perform set_config('complyete.tracker_import','on',true);
 insert into public.projects(client_id,title,office_prefix,project_number,property_address,details,status,original_status,notes,first_contact_date,proposal_sent_date,proposal_accepted_date,filed_date,meeting_date,legacy_assignment,historical_completed_unverified,import_run_id,source_sheet,source_row)
 values(cid,coalesce(nullif(mapped->>'title',''),'Imported project'),nullif(btrim(mapped->>'office_prefix'),''),mapped->>'project_number',mapped->>'property_address',mapped->>'details',status,mapped->>'original_status',mapped->>'notes',
 (mapped->>'first_contact_date')::date,(mapped->>'proposal_sent_date')::date,(mapped->>'proposal_accepted_date')::date,(mapped->>'filed_date')::date,(mapped->>'meeting_date')::date,mapped->>'legacy_assignment',coalesce((mapped->>'historical_completed_unverified')::boolean,false),p_run_id,p_row->>'source_sheet',(p_row->>'source_row')::integer) returning id into pid;
 perform set_config('complyete.tracker_import','off',true);
 -- The tracker's names go on each job. Someone already on the team keeps their jobs: match their
 -- name, or their first name when only one person has it ("Thadd" finds "Thadd Smith").
 -- Anyone else becomes a "Not invited yet" name. This never activates anyone or creates a login.
 for person in select jsonb_array_elements_text(coalesce(mapped->'staff_names','[]')) loop
  if lower(btrim(person)) in ('field','office','tbd','n/a','') then continue; end if;
  perform pg_advisory_xact_lock(hashtextextended('import-staff:' || lower(btrim(person)),0));
  select id into sid from public.staff where lower(display_name)=lower(btrim(person)) order by auth_user_id is null,created_at limit 1;
  if sid is null then
   select (array_agg(id))[1] into sid from public.staff where lower(split_part(display_name,' ',1))=lower(btrim(person)) having count(*)=1;
  end if;
  if sid is null then insert into public.staff(display_name,is_active,is_admin) values(btrim(person),false,false) returning id into sid; end if;
  insert into public.project_staff(project_id,staff_id) values(pid,sid) on conflict do nothing;
 end loop;
 insert into public.import_rows(import_run_id,source_sheet,source_row,source_cells,mapped_values,validation_flags,project_id) values(p_run_id,p_row->>'source_sheet',(p_row->>'source_row')::integer,p_row->'source_cells',mapped,coalesce(p_row->'validation_flags','[]'),pid);
 update public.import_runs set imported_rows=(select count(*) from public.import_rows where import_run_id=p_run_id) where id=p_run_id;
 return pid;
end $$;
-- CREATE OR REPLACE keeps the existing privileges; restate the service-only rule anyway.
revoke execute on function public.import_tracker_row(uuid,jsonb) from public,anon,authenticated;
revoke execute on function public.guard_project_completion() from public,anon,authenticated;
commit;
