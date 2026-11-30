import { CheckboxGroup, Field } from '@/components/action-form';
import type { Tables } from '@/lib/database.types';

export const deadlineKinds = [
  { value: 'permit', label: 'Permit' },
  { value: 'final_sign_off', label: 'Final sign-off' },
];

// Used by Add deadline and Edit deadline.
export function DeadlineFields({ deadline, recipients, chosen = [] }: {
  deadline?: Tables<'deadlines'>;
  recipients: { value: string; label: string }[]; // staff with an email address
  chosen?: string[];
}) {
  return (
    <>
      <Field name="label" label="What’s due" required wide defaultValue={deadline?.label} placeholder="e.g. Order of Conditions expires" />
      <Field name="kind" label="Type" required options={deadlineKinds} defaultValue={deadline?.kind ?? 'permit'} />
      <Field name="due_date" label="Due date" type="date" required defaultValue={deadline?.due_date} />
      <Field
        name="notice_offsets"
        label="Remind this many days before"
        required
        wide
        defaultValue={deadline ? deadline.notice_offsets.join(', ') : '30, 14, 3'}
        hint="Three numbers. Once it’s overdue, a reminder goes out every day at 9 AM until it’s done."
      />
      <input type="hidden" name="recipient_ids_present" value="1" />
      <CheckboxGroup name="recipient_ids" label="Email reminders to" options={recipients} defaultValue={chosen} />
    </>
  );
}
