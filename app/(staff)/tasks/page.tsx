import Link from 'next/link';
import { getWorkspaceData } from '@/lib/features/workspace';
import { requireActiveStaff } from '@/lib/supabase/auth';
import { AddTaskDialog } from '@/components/add-task-dialog';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { TaskRow } from '@/components/task-row';
import { ErrorNotice } from '@/components/error-notice';
import type { Tables } from '@/lib/database.types';
import { addDays, officeToday, projectLabel, projectNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Task = Tables<'tasks'>;

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn('rounded-full border px-3 py-1 text-sm', active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted')}
    >
      {children}
    </Link>
  );
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ who?: string; show?: string }> }) {
  const { who = '', show = '' } = await searchParams;
  const [data, { staff: me }] = await Promise.all([getWorkspaceData({ sections: ['tasks', 'taskStaff', 'projects', 'staff'] }), requireActiveStaff()]);
  const staff = data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }));
  const others = staff.filter((member) => member.value !== me.id);
  const projects = new Map(data.projects.filter((project) => !project.archived_at).map((project) => [project.id, project]));
  const assignedTo = (taskId: string) => data.taskStaff.filter((link) => link.task_id === taskId).map((link) => link.staff_id);
  const showDone = show === 'completed';
  const tasks = data.tasks
    .filter((task) => !task.archived_at && projects.has(task.project_id))
    .filter((task) => (task.status === 'Completed') === showDone)
    .filter((task) => !who || assignedTo(task.id).includes(who))
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));

  const today = officeToday();
  const weekEnd = addDays(today, 7);
  const groups: [string, Task[]][] = showDone
    ? [['Completed', tasks]]
    : [
        ['Overdue', tasks.filter((task) => task.due_date && task.due_date < today)],
        ['Today', tasks.filter((task) => task.due_date === today)],
        ['Next 7 days', tasks.filter((task) => task.due_date && task.due_date > today && task.due_date <= weekEnd)],
        ['Later', tasks.filter((task) => task.due_date && task.due_date > weekEnd)],
        ['No due date', tasks.filter((task) => !task.due_date)],
      ];
  const link = (next: { who?: string; show?: string }) => {
    const query = new URLSearchParams(Object.entries({ who, show, ...next }).filter(([, value]) => value));
    return query.size ? `/tasks?${query}` : '/tasks';
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Everything open across ESE’s projects, by due date."
        actions={<AddTaskDialog primary staff={staff} projects={[...projects.values()].map((project) => ({ value: project.id, label: projectLabel(project) }))} />}
      />
      <ErrorNotice error={data.error} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip href={link({ who: '' })} active={!who}>Everyone</Chip>
        <Chip href={link({ who: me.id })} active={who === me.id}>Mine</Chip>
        {others.map((member) => <Chip key={member.value} href={link({ who: member.value })} active={who === member.value}>{member.label}</Chip>)}
        <span className="ml-auto text-sm">
          <Link href={link({ show: showDone ? '' : 'completed' })} className="text-primary hover:underline">
            {showDone ? 'Show open tasks' : 'Show completed'}
          </Link>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {groups.filter(([, list]) => list.length).map(([title, list]) => (
          <Section key={title} title={title} count={list.length}>
            <ul className="divide-y">
              {list.map((task) => {
                const project = projects.get(task.project_id)!;
                return (
                  <TaskRow
                    key={task.id}
                    task={task}
                    staff={staff}
                    assigned={assignedTo(task.id)}
                    project={{ id: project.id, title: projectNumber(project) || project.title }}
                  />
                );
              })}
            </ul>
          </Section>
        ))}
        {!tasks.length && (
          <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            {showDone ? 'No completed tasks yet.' : who ? 'Nothing open for this person.' : 'Nothing open. Add a task here, or load a preset from a project’s Tasks tab.'}
          </p>
        )}
      </div>
    </>
  );
}
