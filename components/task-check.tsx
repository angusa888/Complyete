'use client';

import { useOptimistic, useTransition } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { updateTaskAction } from '@/app/actions/records';
import type { Tables } from '@/lib/database.types';
import { cn } from '@/lib/utils';

export type CheckTask = Pick<Tables<'tasks'>, 'id' | 'title' | 'description' | 'category' | 'due_date' | 'status'>;

// Saves only the status. Its other details stay as they are.
function saveStatus(task: CheckTask, status: CheckTask['status']) {
  const form = new FormData();
  form.set('id', task.id);
  form.set('title', task.title);
  form.set('description', task.description ?? '');
  form.set('category', task.category);
  form.set('due_date', task.due_date ?? '');
  form.set('status', status);
  return updateTaskAction({}, form);
}

// Mark a task done (or not done) and offer Undo in the toast, so a stray click costs nothing.
// Undo puts back the status it had before, like "In progress".
export async function changeTaskStatus(task: CheckTask, status: CheckTask['status']) {
  const result = await saveStatus(task, status);
  if (result.error) {
    toast.error(result.error);
    return false;
  }
  toast.success(status === 'Completed' ? `Marked “${task.title}” done.` : `Reopened “${task.title}”.`, {
    action: {
      label: 'Undo',
      onClick: () => void saveStatus(task, task.status).then((undo) => undo.error && toast.error(undo.error)),
    },
  });
  return true;
}

// The round button in front of a task. Hovering shows the tick, so it reads as "finish this", not "select this".
export function TaskCheck({ task }: { task: CheckTask }) {
  const [done, setDone] = useOptimistic(task.status === 'Completed');
  const [, startTransition] = useTransition();
  const toggle = () => startTransition(async () => {
    setDone(!done);
    await changeTaskStatus(task, done ? 'To do' : 'Completed');
  });
  const label = done ? `Mark “${task.title}” not done` : `Mark “${task.title}” done`;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={done}
      title={done ? 'Mark not done' : 'Mark done'}
      className={cn(
        'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-muted-foreground/40 text-transparent transition-colors hover:border-primary hover:text-primary',
        done && 'border-primary bg-primary text-primary-foreground hover:text-primary-foreground',
      )}
    >
      <Check className="size-3" strokeWidth={3} />
    </button>
  );
}
