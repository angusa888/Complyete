import { Fragment } from 'react';
import Link from 'next/link';
import { TaskCheck } from '@/components/task-check';
import { TaskDialog } from '@/components/task-dialog';
import { TaskFields, taskCategories } from '@/components/task-fields';
import type { Tables } from '@/lib/database.types';
import { formatDay, officeToday } from '@/lib/format';
import { cn } from '@/lib/utils';

type Option = { value: string; label: string };

// One task: the round button finishes it, clicking its name opens it. Used on project pages, Tasks, Home and client pages.
export function TaskRow({ task, assigned, staff, project, indent = false }: {
  task: Tables<'tasks'>;
  assigned: string[]; // staff ids
  staff: Option[];
  project?: { id: string; title: string }; // shown when the list mixes projects
  indent?: boolean;
}) {
  const done = task.status === 'Completed';
  const overdue = !done && !!task.due_date && task.due_date < officeToday();
  const category = taskCategories.find((option) => option.value === task.category)?.label;
  const people = assigned.map((id) => staff.find((member) => member.value === id)?.label).filter(Boolean).join(', ');
  const meta = [
    project && <Link href={`/projects/${project.id}?tab=tasks`} className="hover:underline">{project.title}</Link>,
    category,
    !done && task.status !== 'To do' && task.status,
    people,
  ].filter(Boolean);
  const checkTask = { id: task.id, title: task.title, description: task.description, category: task.category, due_date: task.due_date, status: task.status };

  return (
    <li className={cn('flex items-start gap-3 py-2.5 pr-4', indent ? 'pl-11' : 'pl-4')}>
      <TaskCheck task={checkTask} />
      <div className="min-w-0 flex-1">
        <TaskDialog
          task={checkTask}
          trigger={<button type="button" className={cn('text-left text-sm font-medium hover:underline', done && 'text-muted-foreground line-through')}>{task.title}</button>}
          summary={[project && project.title, category, task.status].filter(Boolean).join(' · ')}
          details={
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Due</dt>
                <dd className={cn(overdue && 'font-medium text-destructive')}>{formatDay(task.due_date) ?? 'No due date'}{overdue && ' · overdue'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Assigned to</dt>
                <dd>{people || 'No one yet'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Notes</dt>
                <dd className="whitespace-pre-line">{task.description || <span className="text-muted-foreground">—</span>}</dd>
              </div>
              {project && (
                <div className="sm:col-span-2">
                  <Link href={`/projects/${project.id}?tab=tasks`} className="text-primary hover:underline">Open the project</Link>
                </div>
              )}
            </dl>
          }
          editForm={<>
            <input type="hidden" name="id" value={task.id} />
            <TaskFields task={task} staff={staff} assigned={assigned} />
          </>}
        />
        {meta.length > 0 && (
          <div className="text-xs text-muted-foreground">
            {meta.map((part, index) => <Fragment key={index}>{index > 0 && ' · '}{part}</Fragment>)}
          </div>
        )}
      </div>
      {task.due_date && (
        <span className={cn('shrink-0 text-xs', overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>
          {overdue ? 'Overdue · ' : ''}{formatDay(task.due_date)}
        </span>
      )}
    </li>
  );
}
