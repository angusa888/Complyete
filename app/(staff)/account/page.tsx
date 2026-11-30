import { updateEmailAction, updatePasswordAction } from '@/app/actions/auth';
import { Field } from '@/components/action-form';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { requireActiveStaff } from '@/lib/supabase/auth';

function Row({ label, value, action }: { label: string; value: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
      <div className="w-28 text-muted-foreground">{label}</div>
      <div className="min-w-0 flex-1 break-words">{value}</div>
      {action}
    </div>
  );
}

export default async function AccountPage() {
  const { staff } = await requireActiveStaff();
  return (
    <>
      <PageHeader title="Account" description="Your sign-in details." />
      <div className="max-w-2xl">
        <Section title="Profile">
          <div className="divide-y">
            <Row label="Name" value={staff.display_name} />
            <Row
              label="Email"
              value={staff.email ?? '—'}
              action={(
                <FormDialog trigger={<Button variant="outline" size="sm">Change</Button>} title="Change email"
                  description="We’ll send a link to the new address. The change takes effect once you confirm it."
                  action={updateEmailAction} label="Send confirmation">
                  <Field name="email" label="New email" type="email" required wide />
                </FormDialog>
              )}
            />
            <Row
              label="Password"
              value="••••••••••••"
              action={(
                <FormDialog trigger={<Button variant="outline" size="sm">Change</Button>} title="Change password" action={updatePasswordAction} label="Change password">
                  <Field name="password" label="New password" type="password" required wide hint="At least 12 characters." autoComplete="new-password" />
                  <Field name="confirmPassword" label="Type it again" type="password" required wide autoComplete="new-password" />
                </FormDialog>
              )}
            />
          </div>
        </Section>
      </div>
    </>
  );
}
