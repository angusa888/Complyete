'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ActionForm, type Action } from '@/components/action-form';
import { cn } from '@/lib/utils';

export function FormDialog({ trigger, title, description, action, label, wide = false, children }: {
  trigger: React.ReactNode;
  title: string;
  description?: string;
  action: Action;
  label?: string;
  wide?: boolean; // for long forms like the preset editor
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  // Once something's typed, a stray click outside or Escape doesn't throw it away. Cancel and the X still close.
  const keep = (event: Event) => { if (dirty) event.preventDefault(); };
  const show = (next: boolean) => { setOpen(next); setDirty(false); };
  return (
    <Dialog open={open} onOpenChange={show}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn('max-h-[90svh] overflow-y-auto', wide ? 'sm:max-w-3xl' : 'sm:max-w-xl')} onInteractOutside={keep} onEscapeKeyDown={keep}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <ActionForm action={action} label={label} onSuccess={() => show(false)} onCancel={() => show(false)} onDirtyChange={setDirty}>
          {children}
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
