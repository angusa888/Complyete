'use client';

import { useState, useTransition } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { Action } from '@/components/action-form';

export type MenuItem = {
  label: string;
  action: Action;
  fields: Record<string, string>; // sent to the action, e.g. { id }
  confirm?: string;               // ask first, with this question
  danger?: boolean;               // red text
};

export function MoreMenu({ items }: { items: MenuItem[] }) {
  const [asking, setAsking] = useState<MenuItem | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (item: MenuItem) => startTransition(async () => {
    const form = new FormData();
    for (const [key, value] of Object.entries(item.fields)) form.set(key, value);
    const result = await item.action({}, form);
    if (result.error) toast.error(result.error);
    else if (result.success) toast.success(result.success);
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="More actions" disabled={pending}><MoreHorizontal /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {items.map((item) => (
            <DropdownMenuItem key={item.label} variant={item.danger ? 'destructive' : 'default'}
              onSelect={() => (item.confirm ? setAsking(item) : run(item))}>
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={!!asking} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{asking?.label}?</AlertDialogTitle>
            <AlertDialogDescription>{asking?.confirm}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => asking && run(asking)}>{asking?.label}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
