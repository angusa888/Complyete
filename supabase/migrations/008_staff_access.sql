-- Admins manage who can sign in from the Team page. New staff come in through the
-- invite-staff Edge Function; this covers turning access off and on and the admin flag.
begin;

-- Admins can deactivate, reactivate, and grant or remove admin. Nobody can change their
-- own row, so the last admin can't lock everyone out by accident.
create function public.set_staff_access(p_staff_id uuid, p_is_active boolean, p_is_admin boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare me uuid; begin
 me:=public.require_active_staff();
 if not exists(select 1 from public.staff where id=me and is_admin) then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_staff_id=me then raise exception 'You can''t change your own access' using errcode='42501'; end if;
 perform 1 from public.staff where id=p_staff_id for update;
 if not found then raise exception 'Staff member not found' using errcode='P0002'; end if;
 if p_is_active and not exists(select 1 from public.staff where id=p_staff_id and auth_user_id is not null) then
  raise exception 'Send an invite first' using errcode='22023';
 end if;
 update public.staff set is_active=p_is_active, is_admin=p_is_admin and p_is_active where id=p_staff_id;
end $$;

revoke execute on function public.set_staff_access(uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function public.set_staff_access(uuid,boolean,boolean) to authenticated;
commit;
