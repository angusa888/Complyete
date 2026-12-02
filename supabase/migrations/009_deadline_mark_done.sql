begin;
-- A deadline is done when someone marks it done. Signed paperwork is no longer required first,
-- so a permit date or sign-off can stop its reminders with one click.
create or replace function public.guard_deadline() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ begin
 perform 1 from public.projects where id=new.project_id for update;
 if tg_op='UPDATE' and new.project_id<>old.project_id then raise exception 'Project links are immutable'; end if;
 if new.satisfied_at is null then new.satisfied_by:=null;
 elsif tg_op='INSERT' or old.satisfied_at is null then new.satisfied_at:=now(); new.satisfied_by:=public.current_staff_id();
 -- Editing a done deadline keeps who marked it done and when.
 else new.satisfied_at:=old.satisfied_at; new.satisfied_by:=old.satisfied_by; end if;
 return new;
end $$;
revoke execute on function public.guard_deadline() from public,anon,authenticated;

-- Deadlines used to add a required "signed paperwork" item each. Unverified ones become optional,
-- so they no longer block completing the project. Verified ones stay as they are.
update public.document_requirements set is_required=false
 where deadline_id is not null and is_required and verified_version_id is null and label like '% — signed paperwork';
commit;
