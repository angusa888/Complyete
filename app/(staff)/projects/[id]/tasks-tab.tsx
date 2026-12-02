import { Plus } from 'lucide-react';
import { createTaskAction } from '@/app/actions/records';
import { FormDialog } from '@/components/form-dialog';
import { Section } from '@/components/section';
import { TaskFields } from '@/components/task-fields';
import { TaskRow } from '@/components/task-row';
import { Button } from '@/components/ui/button';
import type { Tables } from '@/lib/database.types';

type Task = Tables<'tasks'>;
type Option = { value: string; label: string };

// Subtasks sit right under their parent. A subtask whose parent is in the other list shows on its own.
function withSubtasks(list: Task[]) {
  const ids = new Set(list.map((task) => task.id));
  return list
    .filter((task) => !task.parent_task_id || !ids.has(task.parent_task_id))
    .flatMap((task) => [task, ...list.filter((child) => child.parent_task_id === task.id)]);
}

export function TasksTab({ projectId, tasks, staff, taskStaff, canAdd, presetButton }: {
  projectId: string;
  tasks: Task[];
  staff: Option[];
  taskStaff: Tables<'task_staff'>[];
  canAdd: boolean;
  presetButton: React.ReactNode; // Add from preset
}) {
  const open = withSubtasks(tasks.filter((task) => task.status !== 'Completed'));
  const done = withSubtasks(tasks.filter((task) => task.status === 'Completed'));
  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      staff={staff}
      assigned={taskStaff.filter((link) => link.task_id === task.id).map((link) => link.staff_id)}
      indent={!!task.parent_task_id}
    />
  );

  return (
    <Section
      title="Tasks"
      count={open.length}
      actions={canAdd && (
        <div className="flex gap-2">
          {presetButton}
          <FormDialog trigger={<Button variant="outline" size="sm"><Plus />Add task</Button>} title="New task" action={createTaskAction} label="Add task">
            <input type="hidden" name="project_id" value={projectId} />
            <TaskFields
              staff={staff}
              parents={tasks.filter((task) => !task.parent_task_id && task.status !== 'Completed').map((task) => ({ value: task.id, label: task.title }))}
            />
          </FormDialog>
        </div>
      )}
    >
      {open.length ? <ul className="divide-y">{open.map(row)}</ul> : (
        <p className="p-4 text-sm text-muted-foreground">
          {tasks.length ? 'Nothing left to do here.' : 'No tasks yet. Add one, or use Add from preset to load a standard list like Property Staking.'}
        </p>
      )}
      {done.length > 0 && (
        <details className="border-t">
          <summary className="cursor-pointer px-4 py-2.5 text-sm font-normal text-muted-foreground">Completed ({done.length})</summary>
          <ul className="divide-y border-t">{done.map(row)}</ul>
        </details>
      )}
    </Section>
  );
}
