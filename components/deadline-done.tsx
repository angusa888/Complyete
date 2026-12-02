'use client';

import { useTransition } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { markDeadlineDoneAction, reopenDeadlineAction } from '@/app/actions/deadlines';
import type { Action } from '@/components/action-form';
import { Button } from '@/components/ui/button';

function run(action: Action, id: string) {
  const form = new FormData();
  form.set('id', id);
  return action({}, form);
}

// Marking a deadline done stops its reminder emails. Undo in the toast reopens it, so a stray click costs nothing.
export function DeadlineDoneButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const markDone = () => startTransition(async () => {
    const result = await run(markDeadlineDoneAction, id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.success, {
      action: { label: 'Undo', onClick: () => void run(reopenDeadlineAction, id).then((undo) => undo.error && toast.error(undo.error)) },
    });
  });
  return <Button variant="outline" size="sm" onClick={markDone} disabled={pending}><Check />Mark done</Button>;
}
