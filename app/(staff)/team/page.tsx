import { notFound } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { inviteStaffAction, setStaffAccessAction } from '@/app/actions/team';
import { Field } from '@/components/action-form';
import { ErrorNotice } from '@/components/error-notice';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu, type MenuItem } from '@/components/more-menu';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { WORKSPACE_LOAD_ERROR } from '@/lib/features/shared';
import { requireActiveStaff } from '@/lib/supabase/auth';

type Person = { id: string; auth_user_id: string | null; display_name: string; email: string | null; is_active: boolean; is_admin: boolean };

function InviteFields({ person }: { person?: Person }) {
  return <>
    {person && <input type="hidden" name="staff_id" value={person.id} />}
    <Field name="display_name" label="Name" defaultValue={person?.display_name} required />
    <Field name="email" label="Email" type="email" required autoComplete="off" />
    <label className="flex items-center gap-2 text-sm sm:col-span-2">
      <Checkbox name="is_admin" />Make them an admin, so they can invite people and manage the team too
    </label>
  </>;
}

function menuFor(person: Person): MenuItem[] {
  const access = (label: string, change: string, extra: Partial<MenuItem> = {}): MenuItem => ({ label, action: setStaffAccessAction, fields: { id: person.id, change }, ...extra });
  if (!person.is_active) return [access('Reactivate', 'reactivate')];
  return [
    { label: 'Resend invite', action: inviteStaffAction, fields: { resend: 'true', staff_id: person.id } },
    person.is_admin ? access('Remove admin', 'remove_admin') : access('Make admin', 'make_admin'),
    access('Deactivate', 'deactivate', {
      danger: true,
      confirm: `${person.display_name} won’t be able to sign in. Their name stays on past projects and tasks, and you can reactivate them later.`,
    }),
  ];
}

// Admins only. Everyone else gets a 404, and the database and invite function check again.
export default async function TeamPage() {
  const { supabase, staff: me } = await requireActiveStaff();
  if (!me.is_admin) notFound();
  const { data, error } = await supabase.from('staff').select('id,auth_user_id,display_name,email,is_active,is_admin').order('display_name');
  const people = (data ?? []) as Person[];
  const team = people.filter((person) => person.auth_user_id).sort((a, b) => Number(b.is_active) - Number(a.is_active));
  const notInvited = people.filter((person) => !person.auth_user_id);

  return (
    <>
      <PageHeader title="Team" description="Who can sign in. Invited people get an email to choose a password." />
      <ErrorNotice error={error ? WORKSPACE_LOAD_ERROR : undefined} />
      <div className="grid max-w-3xl grid-cols-1 gap-6">
        <Section
          title="People"
          count={team.filter((person) => person.is_active).length}
          actions={(
            <FormDialog trigger={<Button variant="outline" size="sm"><UserPlus />Invite</Button>} title="Invite someone"
              description="They’ll get an email with a link to choose a password. The link lasts 24 hours."
              action={inviteStaffAction} label="Send invite">
              <InviteFields />
            </FormDialog>
          )}
        >
          <ul className="divide-y">
            {team.map((person) => (
              <li key={person.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {person.display_name}
                    {person.id === me.id && <Badge variant="outline">You</Badge>}
                    {person.is_admin && <Badge variant="secondary">Admin</Badge>}
                    {!person.is_active && <Badge variant="destructive">Deactivated</Badge>}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{person.email ?? 'No email'}</div>
                </div>
                {person.id !== me.id && <MoreMenu items={menuFor(person)} />}
              </li>
            ))}
          </ul>
        </Section>

        {notInvited.length > 0 && (
          <Section title="Not invited yet" count={notInvited.length}>
            <p className="border-b px-4 py-3 text-sm text-muted-foreground">
              Names from the old tracker. Invite someone here, instead of with the button above, to keep the projects and tasks they’re already on.
            </p>
            <ul className="divide-y">
              {notInvited.map((person) => (
                <li key={person.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1 text-sm font-medium">{person.display_name}</div>
                  <FormDialog trigger={<Button variant="outline" size="sm">Invite</Button>} title={`Invite ${person.display_name}`}
                    description="They’ll get an email with a link to choose a password. The link lasts 24 hours."
                    action={inviteStaffAction} label="Send invite">
                    <InviteFields person={person} />
                  </FormDialog>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </>
  );
}
