'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { previewRemindersAction } from '@/app/actions/deadlines';
import type { ActionState } from '@/components/action-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ReminderPreview as Preview } from '@/supabase/functions/_shared/reminders';

// Shows the reminder emails this deadline would send today. Nothing is sent.
export function ReminderPreview({ deadlineId }: { deadlineId: string }) {
  const [result, setResult] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const preview = () => startTransition(async () => {
    const form = new FormData();
    form.set('id', deadlineId);
    const next = await previewRemindersAction({}, form);
    if (next.error) toast.error(next.error);
    else setResult(next);
  });
  const emails = (result?.data ?? []) as Preview[];
  return (
    <>
      <Button variant="ghost" size="sm" onClick={preview} disabled={pending}>Preview email</Button>
      <Dialog open={!!result} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Reminder preview</DialogTitle>
            <DialogDescription>{result?.success}</DialogDescription>
          </DialogHeader>
          {emails.map((email) => (
            <div key={`${email.recipient_email}-${email.stage}`} className="grid gap-1 rounded-md border p-3 text-sm">
              <p className="text-xs text-muted-foreground">To {email.payload.to}</p>
              <p className="font-medium">{email.payload.subject}</p>
              <p className="whitespace-pre-line text-muted-foreground">{email.payload.text}</p>
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
