'use server';

import { revalidatePath } from 'next/cache';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { z } from 'zod';
import { getActiveStaff } from '@/lib/supabase/auth';
import { type ActionState, safeActionError, STAFF_REQUIRED_MESSAGE } from '@/lib/features/shared';
import { formChecked, formText, uuidSchema } from '@/lib/features/validation';

const changes = {
  deactivate: { is_active: false, is_admin: false },
  reactivate: { is_active: true },
  make_admin: { is_admin: true },
  remove_admin: { is_admin: false },
} as const;
const changeSchema = z.enum(['deactivate', 'reactivate', 'make_admin', 'remove_admin']);

async function adminContext() {
  const context = await getActiveStaff();
  if (!context) return { error: STAFF_REQUIRED_MESSAGE };
  if (!context.staff.is_admin) return { error: 'Only admins can manage the team.' };
  return { context };
}

// The invite-staff Edge Function holds the service key, creates the sign-in account and has
// Supabase email the link. Its error messages are written for the admin, so show them as they are.
export async function inviteStaffAction(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { context, error } = await adminContext();
  if (!context) return { error };
  const staffId = formText(form, 'staff_id');
  if (staffId && !uuidSchema.safeParse(staffId).success) return { error: 'That staff member no longer exists.' };
  const resend = form.get('resend') === 'true';
  const body = resend
    ? { resend: true, staff_id: staffId }
    : { email: formText(form, 'email'), display_name: formText(form, 'display_name'), is_admin: formChecked(form, 'is_admin'), ...(staffId ? { staff_id: staffId } : {}) };
  try {
    const { data, error: invokeError } = await context.supabase.functions.invoke<{ email: string }>('invite-staff', { body });
    if (invokeError) {
      const reply = invokeError instanceof FunctionsHttpError ? await invokeError.context.json().catch(() => null) : null;
      return { error: typeof reply?.error === 'string' ? reply.error : 'The invite couldn’t be sent. Try again in a minute.' };
    }
    revalidatePath('/team');
    return { success: `${resend ? 'Sent the invite again' : 'Invite sent'} to ${data?.email ?? 'them'}.` };
  } catch {
    return { error: 'The invite couldn’t be sent. Try again in a minute.' };
  }
}

export async function setStaffAccessAction(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { context, error } = await adminContext();
  if (!context) return { error };
  const id = uuidSchema.safeParse(form.get('id'));
  const change = changeSchema.safeParse(form.get('change'));
  if (!id.success || !change.success) return { error: 'That change isn’t available.' };
  try {
    const { data: person, error: readError } = await context.supabase.from('staff').select('display_name,is_active,is_admin').eq('id', id.data).maybeSingle();
    if (readError) throw readError;
    if (!person) return { error: 'That staff member no longer exists.' };
    const next = { is_active: person.is_active, is_admin: person.is_admin, ...changes[change.data] };
    const { error: rpcError } = await context.supabase.rpc('set_staff_access', { p_staff_id: id.data, p_is_active: next.is_active, p_is_admin: next.is_admin });
    if (rpcError) {
      if (rpcError.code === '22023') return { error: `Send ${person.display_name} an invite first.` };
      if (rpcError.code === 'P0002') return { error: 'That staff member no longer exists.' };
      throw rpcError;
    }
    revalidatePath('/team');
    const done = { deactivate: 'is deactivated', reactivate: 'can sign in again', make_admin: 'is now an admin', remove_admin: 'is no longer an admin' };
    return { success: `${person.display_name} ${done[change.data]}.` };
  } catch (caught) {
    return { error: safeActionError(caught) };
  }
}
