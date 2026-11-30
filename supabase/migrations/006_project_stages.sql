-- Project status uses ESE's own work stages (the Setup sheet in Thadd's tracker)
-- instead of Active / On hold / Completed / Archived.
-- Archiving is separate: projects already have archived_at.
begin;

-- Returns the stage a tracker label names, ignoring case and spaces, or null.
create function public.project_stage_from_label(p_label text) returns text
language sql immutable set search_path=public,pg_temp as $$
 select s from unnest(array['Estimating','Proposal Sent','Not Returned','Waiting','Field','Computations',
  'Drafting','Design','Permitting','Construction LO','Inactive','Completed']) s
 where lower(s)=lower(btrim(p_label));
$$;

alter table public.projects drop constraint projects_status_check;

-- Existing rows: Archived becomes archived_at. Open projects take the tracker's
-- own stage when it has one, otherwise Waiting. Completed stays Completed.
update public.projects set archived_at=coalesce(archived_at,now()) where status='Archived';
update public.projects
 set status=coalesce(nullif(public.project_stage_from_label(original_status),'Completed'),'Waiting')
 where status<>'Completed';

alter table public.projects alter column status set default 'Waiting';
alter table public.projects add constraint projects_status_check check (status in ('Estimating','Proposal Sent',
 'Not Returned','Waiting','Field','Computations','Drafting','Design','Permitting','Construction LO','Inactive','Completed'));

-- Reopening a completed project (from 003) now sends it back to Waiting.
create or replace function public.reopen_project_if_needed(p_project_id uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin
 perform 1 from public.projects where id=p_project_id for update;
 update public.projects set status='Waiting',completed_at=null,completed_by=null where id=p_project_id and status='Completed' and cardinality(public.project_completion_errors(p_project_id))>0;
end $$;

-- Tracker import (from 004): use the row's own stage. Historical completions still
-- import as open, flagged by historical_completed_unverified, since completing
-- a project requires its paperwork checks.
create or replace function public.import_tracker_row(p_run_id uuid,p_row jsonb) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare pid uuid; cid bigint; label text; mapped jsonb; rid uuid; person text; sid uuid; begin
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
 insert into public.projects(client_id,title,project_number,property_address,details,status,original_status,notes,first_contact_date,proposal_sent_date,proposal_accepted_date,filed_date,meeting_date,legacy_assignment,historical_completed_unverified,import_run_id,source_sheet,source_row)
 values(cid,coalesce(nullif(mapped->>'title',''),'Imported project'),mapped->>'project_number',mapped->>'property_address',mapped->>'details',coalesce(nullif(public.project_stage_from_label(mapped->>'original_status'),'Completed'),'Waiting'),mapped->>'original_status',mapped->>'notes',
 (mapped->>'first_contact_date')::date,(mapped->>'proposal_sent_date')::date,(mapped->>'proposal_accepted_date')::date,(mapped->>'filed_date')::date,(mapped->>'meeting_date')::date,mapped->>'legacy_assignment',coalesce((mapped->>'historical_completed_unverified')::boolean,false),p_run_id,p_row->>'source_sheet',(p_row->>'source_row')::integer) returning id into pid;
 -- Historical display-only staff entries, never activation/Auth provisioning.
 for person in select jsonb_array_elements_text(coalesce(mapped->'staff_names','[]')) loop
  if lower(btrim(person)) in ('field','office','tbd','n/a','') then continue; end if;
  perform pg_advisory_xact_lock(hashtextextended('import-staff:' || person,0));
  select id into sid from public.staff where display_name=person and auth_user_id is null order by created_at limit 1;
  if sid is null then insert into public.staff(display_name,is_active,is_admin) values(person,false,false) returning id into sid; end if;
  insert into public.project_staff(project_id,staff_id) values(pid,sid) on conflict do nothing;
 end loop;
 insert into public.import_rows(import_run_id,source_sheet,source_row,source_cells,mapped_values,validation_flags,project_id) values(p_run_id,p_row->>'source_sheet',(p_row->>'source_row')::integer,p_row->'source_cells',mapped,coalesce(p_row->'validation_flags','[]'),pid);
 update public.import_runs set imported_rows=(select count(*) from public.import_rows where import_run_id=p_run_id) where id=p_run_id;
 return pid;
end $$;

commit;
