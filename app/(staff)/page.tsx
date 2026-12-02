import Link from 'next/link';
import { Phone } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { createCallAction } from '@/app/actions/records';
import { CallFields } from '@/components/call-fields';
import { CallItem } from '@/components/call-item';
import { DeadlineDoneButton } from '@/components/deadline-done';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { TaskRow } from '@/components/task-row';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { callOptions } from '@/lib/call-options';
import { addDays, formatDay, officeToday } from '@/lib/format';

// Home is a to-do list: what's due this week, deadlines coming up, and the latest calls.
export default async function Home() {
  const data = await getWorkspaceData({ sections: ['tasks', 'taskStaff', 'projects', 'deadlines', 'calls', 'callUpdates', 'clients', 'staff'] });
  const today = officeToday();
  const projects = new Map(data.projects.filter((project) => !project.archived_at).map((project) => [project.id, project]));
  const projectLabel = (id: string) => {
    const project = projects.get(id)!;
    return [project.office_prefix, project.project_number].filter(Boolean).join('') || project.title;
  };
  const staff = data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }));
  const tasks = data.tasks
    .filter((task) => !task.archived_at && task.status !== 'Completed' && projects.has(task.project_id) && task.due_date && task.due_date <= addDays(today, 7))
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  const deadlines = data.deadlines
    .filter((deadline) => !deadline.archived_at && !deadline.satisfied_at && projects.has(deadline.project_id) && deadline.due_date <= addDays(today, 30))
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const calls = data.calls.filter((call) => !call.deleted_at).slice(0, 5);
  const clients = new Map(data.clients.map((client) => [client.id, client]));
  const staffNames = Object.fromEntries(data.staff.map((member) => [member.id, member.display_name]));
  const heading = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${today}T00:00:00Z`));

  return (
    <>
      <PageHeader title={heading} description="What needs attention this week." />
      <ErrorNotice error={data.error} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid grid-cols-1 gap-6">
          <Section title="Tasks due this week" count={tasks.length} actions={<Link href="/tasks" className="text-sm text-primary hover:underline">All tasks</Link>}>
            {tasks.length ? (
              <ul className="divide-y">
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    staff={staff}
                    assigned={data.taskStaff.filter((link) => link.task_id === task.id).map((link) => link.staff_id)}
                    project={{ id: task.project_id, title: projectLabel(task.project_id) }}
                  />
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">Nothing due in the next 7 days.</p>
            )}
          </Section>

          <Section title="Deadlines in the next 30 days" count={deadlines.length}>
            {deadlines.length ? (
              <ul className="divide-y">
                {deadlines.map((deadline) => (
                  <li key={deadline.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <Link href={`/projects/${deadline.project_id}?tab=deadlines`} className="font-medium hover:underline">{deadline.label}</Link>
                      <div className="text-xs text-muted-foreground">{projectLabel(deadline.project_id)} · {deadline.kind === 'permit' ? 'Permit' : 'Final sign-off'}</div>
                    </div>
                    <Badge variant={deadline.due_date < today ? 'destructive' : 'outline'}>
                      {deadline.due_date < today ? 'Overdue' : 'Due'} {formatDay(deadline.due_date)}
                    </Badge>
                    <DeadlineDoneButton id={deadline.id} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">No permit or sign-off dates in the next 30 days.</p>
            )}
          </Section>
        </div>

        <Section
          title="Recent calls"
          actions={
            <FormDialog trigger={<Button variant="outline" size="sm"><Phone />Log call</Button>} title="Log a call" action={createCallAction} label="Save call">
              <CallFields {...callOptions(data.clients, data.projects)} />
            </FormDialog>
          }
        >
          {calls.length ? (
            <ul className="divide-y">
              {calls.map((call) => (
                <CallItem
                  key={call.id}
                  call={call}
                  updates={data.callUpdates.filter((update) => update.call_log_id === call.id)}
                  client={call.client_id ? clients.get(call.client_id) : undefined}
                  project={call.project_id ? projects.get(call.project_id) : undefined}
                  staffNames={staffNames}
                />
              ))}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No calls logged yet.</p>
          )}
          <div className="border-t px-4 py-2.5 text-sm"><Link href="/calls" className="text-primary hover:underline">All calls</Link></div>
        </Section>
      </div>
    </>
  );
}
