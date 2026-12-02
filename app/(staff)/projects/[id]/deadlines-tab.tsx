import { Plus } from 'lucide-react';
import { reopenDeadlineAction, saveDeadlineAction } from '@/app/actions/deadlines';
import { DeadlineDoneButton } from '@/components/deadline-done';
import { DeadlineFields, deadlineKinds } from '@/components/deadline-fields';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { ReminderPreview } from '@/components/reminder-preview';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { WorkspaceData } from '@/lib/features/workspace';
import { formatDate, formatDay, officeToday } from '@/lib/format';

export function DeadlinesTab({ projectId, deadlines, recipients, deliveries, staff, canAdd }: {
  projectId: string;
  deadlines: WorkspaceData['deadlines'];
  recipients: WorkspaceData['deadlineRecipients'];
  deliveries: WorkspaceData['reminderDeliveries'];
  staff: WorkspaceData['staff'];
  canAdd: boolean;
}) {
  const today = officeToday();
  const emailable = staff.filter((member) => member.is_active && member.email).map((member) => ({ value: member.id, label: member.display_name }));
  const names = new Map(staff.map((member) => [member.id, member.display_name]));

  return (
    <Section
      title="Deadlines"
      count={deadlines.filter((deadline) => !deadline.satisfied_at).length}
      actions={canAdd && (
        <FormDialog
          trigger={<Button variant="outline" size="sm"><Plus />Add deadline</Button>}
          title="New deadline"
          description="Complyete emails the people you pick before it’s due, and every day once it’s overdue, until someone marks it done."
          action={saveDeadlineAction}
          label="Add deadline"
        >
          <input type="hidden" name="project_id" value={projectId} />
          <DeadlineFields recipients={emailable} />
        </FormDialog>
      )}
    >
      {deadlines.length ? (
        <ul className="divide-y">
          {deadlines.map((deadline) => {
            const chosen = recipients.filter((row) => row.deadline_id === deadline.id).map((row) => row.staff_id);
            const sent = deliveries.filter((row) => row.deadline_id === deadline.id);
            const overdue = !deadline.satisfied_at && deadline.due_date < today;
            return (
              <li key={deadline.id} className="flex flex-wrap items-start gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 grow basis-60">
                  <div className="font-medium">{deadline.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {[
                      deadlineKinds.find((kind) => kind.value === deadline.kind)?.label,
                      `Reminders ${deadline.notice_offsets.join(', ')} days before`,
                      chosen.map((id) => names.get(id)).filter(Boolean).join(', ') || 'No one to remind',
                      deadline.satisfied_at && `Marked done ${formatDate(deadline.satisfied_at)}${deadline.satisfied_by ? ` by ${names.get(deadline.satisfied_by) ?? 'staff'}` : ''}`,
                    ].filter(Boolean).join(' · ')}
                  </div>
                  {sent.length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs font-normal text-muted-foreground">Reminder log ({sent.length})</summary>
                      <ul className="mt-1 grid gap-0.5 text-xs text-muted-foreground">
                        {sent.map((row) => (
                          <li key={row.id}>{formatDate(row.created_at)} · {row.stage} · {row.recipient_email} · {row.state}{row.last_error ? ` (${row.last_error})` : ''}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {deadline.satisfied_at ? (
                    <Badge variant="secondary">Done</Badge>
                  ) : (
                    <>
                      <Badge variant={overdue ? 'destructive' : 'outline'}>{overdue ? 'Overdue' : 'Due'} {formatDay(deadline.due_date)}</Badge>
                      <DeadlineDoneButton id={deadline.id} />
                      <ReminderPreview deadlineId={deadline.id} />
                    </>
                  )}
                  <FormDialog trigger={<Button variant="ghost" size="sm">Edit</Button>} title="Edit deadline" action={saveDeadlineAction}>
                    <input type="hidden" name="id" value={deadline.id} />
                    <input type="hidden" name="project_id" value={projectId} />
                    <DeadlineFields deadline={deadline} recipients={emailable} chosen={chosen} />
                  </FormDialog>
                  {deadline.satisfied_at && (
                    <MoreMenu items={[{ label: 'Reopen deadline', action: reopenDeadlineAction, fields: { id: deadline.id }, confirm: 'Its reminder emails start again.' }]} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="p-4 text-sm text-muted-foreground">No deadlines yet. Add permit and sign-off dates here to get email reminders.</p>
      )}
    </Section>
  );
}
