import { Fragment } from 'react';
import Link from 'next/link';
import { updateTaskAction } from '@/app/actions/records';
import { FormDialog } from '@/components/form-dialog';
import { TaskCheck } from '@/components/task-check';
import { TaskFields, taskCategories } from '@/components/task-fields';
import type { Tables } from '@/lib/database.types';
import { formatDay, officeToday } from '@/lib/format';
import { cn } from '@/lib/utils';

type Option = { value: string; label: string };

// One task: tick it off, or click its name to edit. Used on project pages, Tasks and Home.
export function TaskRow({ task, assigned, staff, project, indent = false }: {
  task: Tables<'tasks'>;
  assigned: string[]; // staff ids
  staff: Option[];
  project?: { id: string; title: string }; // shown when the list mixes projects
  indent?: boolean;
}) {
  const done = task.status === 'Completed';
  const overdue = !done && !!task.due_date && task.due_date < officeToday();
  const meta = [
    project && <Link href={`/projects/${project.id}?tab=tasks`} className="hover:underline">{project.title}</Link>,
    taskCategories.find((category) => category.value === task.category)?.label,
    !done && task.status !== 'To do' && task.status,
    assigned.map((id) => staff.find((member) => member.value === id)?.label).filter(Boolean).join(', '),
  ].filter(Boolean);

  return (
    <li className={cn('flex items-start gap-3 py-2.5 pr-4', indent ? 'pl-11' : 'pl-4')}>
      <TaskCheck task={{ id: task.id, title: task.title, description: task.description, category: task.category, due_date: task.due_date, status: task.status }} />
      <div className="min-w-0 flex-1">
        <FormDialog
          trigger={<button type="button" className={cn('text-left text-sm font-medium hover:underline', done && 'text-muted-foreground line-through')}>{task.title}</button>}
          title="Edit task"
          action={updateTaskAction}
        >
          <input type="hidden" name="id" value={task.id} />
          <TaskFields task={task} staff={staff} assigned={assigned} />
        </FormDialog>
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
