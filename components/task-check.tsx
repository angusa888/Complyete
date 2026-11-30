'use client';

import { useOptimistic, useTransition } from 'react';
import { toast } from 'sonner';
import { updateTaskAction } from '@/app/actions/records';
import { Checkbox } from '@/components/ui/checkbox';
import type { Tables } from '@/lib/database.types';

type Task = Pick<Tables<'tasks'>, 'id' | 'title' | 'description' | 'category' | 'due_date' | 'status'>;

// Ticking a task saves right away. Its other details stay as they are.
export function TaskCheck({ task }: { task: Task }) {
  const [checked, setChecked] = useOptimistic(task.status === 'Completed');
  const [, startTransition] = useTransition();
  const toggle = (done: boolean) => startTransition(async () => {
    setChecked(done);
    const form = new FormData();
    form.set('id', task.id);
    form.set('title', task.title);
    form.set('description', task.description ?? '');
    form.set('category', task.category);
    form.set('due_date', task.due_date ?? '');
    form.set('status', done ? 'Completed' : 'To do');
    const result = await updateTaskAction({}, form);
    if (result.error) toast.error(result.error);
  });
  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => toggle(value === true)}
      aria-label={checked ? `Mark “${task.title}” not done` : `Mark “${task.title}” done`}
      className="mt-0.5"
    />
  );
}
