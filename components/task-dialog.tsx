'use client';

import { useState, useTransition } from 'react';
import { Check, Pencil, RotateCcw } from 'lucide-react';
import { updateTaskAction } from '@/app/actions/records';
import { ActionForm } from '@/components/action-form';
import { changeTaskStatus, type CheckTask } from '@/components/task-check';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

// Clicking a task opens the task itself: its details, Mark done, and Edit for changing it.
export function TaskDialog({ trigger, task, summary, details, editForm }: {
  trigger: React.ReactNode;
  task: CheckTask;
  summary: React.ReactNode; // project, type and status, under the title
  details: React.ReactNode; // due date, people, notes
  editForm: React.ReactNode; // the Edit task fields
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const done = task.status === 'Completed';
  const show = (next: boolean) => { setOpen(next); setEditing(false); setDirty(false); };
  const keep = (event: Event) => { if (dirty) event.preventDefault(); };
  const toggle = () => startTransition(async () => {
    if (await changeTaskStatus(task, done ? 'To do' : 'Completed')) show(false);
  });

  return (
    <Dialog open={open} onOpenChange={show}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl" onInteractOutside={keep} onEscapeKeyDown={keep}>
        <DialogHeader className="pr-8">
          <DialogTitle>{editing ? 'Edit task' : task.title}</DialogTitle>
          {!editing && <DialogDescription asChild><div>{summary}</div></DialogDescription>}
        </DialogHeader>
        {editing ? (
          <ActionForm action={updateTaskAction} onSuccess={() => show(false)} onCancel={() => { setEditing(false); setDirty(false); }} onDirtyChange={setDirty}>
            {editForm}
          </ActionForm>
        ) : (
          <>
            {details}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
              <Button variant="outline" onClick={() => setEditing(true)}><Pencil />Edit</Button>
              <Button variant={done ? 'outline' : 'default'} onClick={toggle} disabled={pending}>
                {done ? <><RotateCcw />Mark not done</> : <><Check />Mark done</>}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
